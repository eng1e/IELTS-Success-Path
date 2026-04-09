import { Router } from "express";
import multer from "multer";
import { db } from "@workspace/db";
import {
  listeningSourcesTable,
  vocabularyItemsTable,
  listeningQuizResultsTable,
  usersTable,
  activityLogTable,
  userBadgesTable,
  badgesTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

const XP_PER_LEVEL = 500;

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m?.[1]) return m[1];
  }
  return null;
}

// GET recent sources
router.get("/listening/sources/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const sources = await db
      .select()
      .from(listeningSourcesTable)
      .where(eq(listeningSourcesTable.userId, userId))
      .orderBy(desc(listeningSourcesTable.createdAt))
      .limit(20);
    res.json(sources);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch sources" });
  }
});

// ── YouTube InnerTube constants (same as youtube-transcript library) ──────────
const INNERTUBE_URL = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
const INNERTUBE_CLIENT_VERSION = "20.10.38";
const INNERTUBE_USER_AGENT = `com.google.android.youtube/${INNERTUBE_CLIENT_VERSION} (Linux; U; Android 14)`;
const INNERTUBE_BODY = {
  context: { client: { clientName: "ANDROID", clientVersion: INNERTUBE_CLIENT_VERSION } },
};

// Language priority order: manual English first, then auto-generated English variants
const LANG_PRIORITY = ["en", "en-US", "en-GB", "en-CA", "en-AU", "a.en", "a.en-US"];

interface CaptionTrack {
  baseUrl: string;
  languageCode: string;
  name?: { simpleText?: string };
  kind?: string; // "asr" = auto-generated
}

async function fetchYouTubeCaptionTracks(videoId: string): Promise<CaptionTrack[]> {
  const res = await fetch(INNERTUBE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": INNERTUBE_USER_AGENT },
    body: JSON.stringify({ ...INNERTUBE_BODY, videoId }),
  });
  if (!res.ok) throw new Error(`InnerTube API returned ${res.status}`);
  const data = await res.json() as any;
  const tracks: CaptionTrack[] =
    data?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  return tracks;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

async function fetchTranscriptFromUrl(baseUrl: string): Promise<string> {
  // Use fmt=json3 to get structured JSON instead of XML — more reliable
  const url = baseUrl.includes("?") ? `${baseUrl}&fmt=json3` : `${baseUrl}?fmt=json3`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": INNERTUBE_USER_AGENT,
      "Accept": "application/json, text/plain, */*",
    },
  });
  if (!res.ok) throw new Error(`Caption URL returned ${res.status}`);
  const contentType = res.headers.get("content-type") ?? "";

  const body = await res.text();

  // Try to detect JSON3 format (YouTube returns it as text or JSON)
  const trimmed = body.trimStart();
  if (trimmed.startsWith("{")) {
    try {
      const data = JSON.parse(body) as any;
      const events: any[] = data?.events ?? [];
      const parts: string[] = [];
      for (const event of events) {
        if (!event.segs) continue;
        for (const seg of event.segs) {
          if (seg.utf8 && seg.utf8 !== "\n") parts.push(seg.utf8.trim());
        }
      }
      const result = parts.join(" ").replace(/\s+/g, " ").trim();
      console.log(`[YouTube] JSON3 parse: ${events.length} events → ${result.length} chars`);
      return result;
    } catch {
      // fall through to XML
    }
  }

  // XML parse — YouTube timedtext format uses <p> or <text> elements
  // format="3" uses <p t="ms" d="ms">text</p>
  // older format uses <text start="s" dur="s">text</text>
  console.log(`[YouTube] XML parse, first 300 chars: ${body.slice(0, 300)}`);
  const chunks: string[] = [];

  // Match <p> elements (timedtext format 3)
  const reP = /<p(?:[^>]*)>([\s\S]*?)<\/p>/g;
  let m: RegExpExecArray | null;
  while ((m = reP.exec(body)) !== null) {
    const inner = m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const clean = decodeHtmlEntities(inner);
    if (clean) chunks.push(clean);
  }

  // If no <p> found, try <text> elements (older format)
  if (chunks.length === 0) {
    const reT = /<text(?:[^>]*)>([\s\S]*?)<\/text>/g;
    while ((m = reT.exec(body)) !== null) {
      const inner = m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      const clean = decodeHtmlEntities(inner);
      if (clean) chunks.push(clean);
    }
  }

  console.log(`[YouTube] XML parse found ${chunks.length} segments`);
  return chunks.join(" ");
}

// POST fetch YouTube transcript + metadata
router.post("/listening/fetch-youtube", async (req, res) => {
  try {
    const { url } = req.body as { url: string };
    if (!url) { res.status(400).json({ error: "URL is required" }); return; }

    const videoId = extractYouTubeId(url.trim());
    if (!videoId) { res.status(400).json({ error: "Invalid YouTube URL" }); return; }

    // Get video metadata via oEmbed
    let title = "YouTube Video";
    let thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
      );
      if (oembedRes.ok) {
        const meta = await oembedRes.json() as { title?: string; thumbnail_url?: string };
        if (meta.title) title = meta.title;
        if (meta.thumbnail_url) thumbnail = meta.thumbnail_url;
      }
    } catch {
      // Ignore metadata errors
    }

    // ── Step 1: Get all available caption tracks from InnerTube ────────────────
    let tracks: CaptionTrack[] = [];
    try {
      tracks = await fetchYouTubeCaptionTracks(videoId);
      const trackInfo = tracks.map(t =>
        `${t.languageCode}${t.kind === "asr" ? " (auto)" : " (manual)"} — "${t.name?.simpleText ?? ""}"`
      );
      console.log(`[YouTube] videoId=${videoId} | Available caption tracks (${tracks.length}):`);
      trackInfo.forEach(t => console.log(`  • ${t}`));
    } catch (err) {
      console.warn("[YouTube] InnerTube API failed:", err);
    }

    // ── Step 2: Select the best English track ─────────────────────────────────
    let selectedTrack: CaptionTrack | undefined;

    // Try priority English languages first (manual before auto)
    for (const lang of LANG_PRIORITY) {
      selectedTrack = tracks.find(t => t.languageCode === lang);
      if (selectedTrack) {
        console.log(`[YouTube] Selected track: ${lang} (${selectedTrack.kind === "asr" ? "auto-generated" : "manual"})`);
        break;
      }
    }

    // Fallback: any English-like track
    if (!selectedTrack) {
      selectedTrack = tracks.find(t => t.languageCode.startsWith("en"));
      if (selectedTrack) {
        console.log(`[YouTube] Fallback to first English track: ${selectedTrack.languageCode}`);
      }
    }

    // Fallback: any track at all (first available language)
    if (!selectedTrack && tracks.length > 0) {
      selectedTrack = tracks[0];
      console.log(`[YouTube] No English track found. Using first available: ${selectedTrack.languageCode}`);
    }

    // ── Step 3: Fetch transcript text (try selected track, then all remaining) ──
    let rawTranscript = "";
    const tracksToTry = selectedTrack
      ? [selectedTrack, ...tracks.filter(t => t !== selectedTrack)]
      : tracks;

    for (const track of tracksToTry) {
      try {
        const text = await fetchTranscriptFromUrl(track.baseUrl);
        if (text && text.length >= 50) {
          rawTranscript = text;
          console.log(`[YouTube] Got transcript from track ${track.languageCode} (${text.length} chars)`);
          break;
        } else {
          console.warn(`[YouTube] Track ${track.languageCode} returned ${text.length} chars — skipping`);
        }
      } catch (err: any) {
        console.warn(`[YouTube] Track ${track.languageCode} fetch failed: ${err?.message}`);
      }
    }

    if (!rawTranscript) {
      console.error(`[YouTube] All ${tracks.length} track(s) failed for videoId=${videoId}`);
      res.status(422).json({
        error: tracks.length === 0
          ? "This video has no captions enabled. Please try a video with English subtitles, or upload an audio file instead."
          : `Captions exist for this video (${tracks.map(t => t.languageCode).join(", ")}) but could not be downloaded. Please upload an audio file instead.`,
      });
      return;
    }

    // ── Step 4: Clean and validate transcript ─────────────────────────────────
    const transcript = rawTranscript
      .replace(/\[.*?\]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 8000);

    if (transcript.length < 50) {
      res.status(422).json({ error: "Transcript is too short. Please try a different video." });
      return;
    }

    console.log(`[YouTube] Success! Transcript length: ${transcript.length} chars. Title: "${title}"`);
    res.json({ videoId, title, thumbnail, transcript, type: "youtube" });
  } catch (err) {
    console.error("YouTube fetch error:", err);
    res.status(500).json({ error: "Failed to fetch YouTube content" });
  }
});

// POST transcribe uploaded audio via Whisper
router.post("/listening/transcribe-audio", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) { res.status(400).json({ error: "No audio file provided" }); return; }

    const { buffer, originalname, mimetype } = req.file;
    const title = (req.body.title as string) || originalname || "Uploaded Audio";

    const file = new File([buffer], originalname || "audio.mp3", { type: mimetype });

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: "en",
    });

    const transcript = transcription.text?.trim().slice(0, 8000) ?? "";
    if (!transcript || transcript.length < 50) {
      res.status(422).json({ error: "Could not extract transcript from audio. Please ensure the audio contains clear English speech." });
      return;
    }

    res.json({ title, transcript, type: "audio" });
  } catch (err) {
    console.error("Audio transcription error:", err);
    res.status(500).json({ error: "Audio transcription failed" });
  }
});

// POST save a source
router.post("/listening/sources", async (req, res) => {
  try {
    const data = req.body;
    const [source] = await db.insert(listeningSourcesTable).values({
      userId: data.userId ?? 1,
      type: data.type,
      sourceUrl: data.sourceUrl,
      videoId: data.videoId,
      title: data.title,
      thumbnail: data.thumbnail,
      transcript: data.transcript,
      cefrLevel: data.cefrLevel,
      duration: data.duration,
    }).returning();
    res.json(source);
  } catch (err) {
    console.error("Save source error:", err);
    res.status(500).json({ error: "Failed to save source" });
  }
});

// POST generate AI quiz from transcript
router.post("/ai/listening-quiz", async (req, res) => {
  try {
    const { transcript, title } = req.body as { transcript: string; title?: string };
    if (!transcript || transcript.trim().length < 100) {
      res.status(400).json({ error: "Transcript is too short" });
      return;
    }

    const truncated = transcript.trim().slice(0, 4000);

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2000,
      messages: [
        {
          role: "system",
          content: `You are an expert IELTS test designer. Create engaging, academically rigorous listening comprehension quizzes from transcripts. Always return valid JSON only — no markdown, no extra text outside the JSON.`,
        },
        {
          role: "user",
          content: `Create an IELTS-style listening quiz from this transcript.
${title ? `Title: "${title}"` : ""}

Transcript:
"${truncated}"

Return this exact JSON structure:
{
  "cefrLevel": "<A1|A2|B1|B2|C1|C2>",
  "topicSummary": "<2 sentences summarising the topic>",
  "questions": [
    {
      "id": "q1",
      "type": "fill_blank",
      "text": "<complete sentence from the transcript with ONE key academic word replaced by _____>",
      "answer": "<the exact missing word>",
      "explanation": "<why this word is important + any connected speech note>",
      "vocabularyWord": "<the answer word>",
      "connectedSpeechNote": "<brief pronunciation tip if relevant, otherwise null>"
    },
    {
      "id": "q2",
      "type": "fill_blank",
      "text": "<another sentence with _____ blank>",
      "answer": "<missing word>",
      "explanation": "<explanation>",
      "vocabularyWord": "<word>",
      "connectedSpeechNote": null
    },
    {
      "id": "q3",
      "type": "fill_blank",
      "text": "<another sentence with _____ blank>",
      "answer": "<missing word>",
      "explanation": "<explanation>",
      "vocabularyWord": "<word>",
      "connectedSpeechNote": null
    },
    {
      "id": "q4",
      "type": "mcq",
      "text": "<question about a key concept from the transcript>",
      "answer": "<exact text of the correct option>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "explanation": "<why this is correct and why others are wrong>",
      "vocabularyWord": null,
      "connectedSpeechNote": null
    },
    {
      "id": "q5",
      "type": "mcq",
      "text": "<another question about inference or main idea>",
      "answer": "<exact text of the correct option>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "explanation": "<explanation>",
      "vocabularyWord": null,
      "connectedSpeechNote": null
    }
  ],
  "keyVocabulary": [
    { "word": "<academic word>", "definition": "<clear definition>", "context": "<sentence from transcript>", "difficulty": "<B2|C1|C2>" },
    { "word": "<another word>", "definition": "<definition>", "context": "<sentence>", "difficulty": "<level>" },
    { "word": "<another word>", "definition": "<definition>", "context": "<sentence>", "difficulty": "<level>" },
    { "word": "<another word>", "definition": "<definition>", "context": "<sentence>", "difficulty": "<level>" },
    { "word": "<another word>", "definition": "<definition>", "context": "<sentence>", "difficulty": "<level>" }
  ]
}

Requirements:
- Fill-blank: use ACTUAL sentences from the transcript with one key word blanked out
- MCQ: test comprehension, inference, and vocabulary in context
- Make all 5 questions genuinely challenging (B2-C1 level)
- keyVocabulary must contain exactly 5 academic/difficult words from the transcript`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let quiz: object;
    try {
      quiz = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      quiz = match ? JSON.parse(match[0]) : { error: "Quiz generation failed" };
    }
    res.json(quiz);
  } catch (err) {
    console.error("Quiz generation error:", err);
    res.status(500).json({ error: "Failed to generate quiz" });
  }
});

// POST award XP for completing a listening activity
router.post("/listening/award-xp", async (req, res) => {
  try {
    const { userId = 1, score, maxScore, sourceTitle, cefrLevel, sourceId, answers } = req.body;

    const pct = maxScore > 0 ? score / maxScore : 0;
    const baseXp = Math.round(pct * 50) + 10;
    const bonusXp = pct >= 0.8 ? 20 : pct >= 0.6 ? 10 : 0;
    const totalXp = baseXp + bonusXp;

    // Save quiz result
    await db.insert(listeningQuizResultsTable).values({
      userId,
      sourceId: sourceId ?? null,
      sourceTitle,
      score,
      maxScore,
      cefrLevel: cefrLevel ?? "B1",
      xpEarned: totalXp,
      answers: answers ?? [],
    });

    // Update user XP and streak
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    const lastActive = user.lastActiveDate;
    const newStreak = lastActive === yesterday ? user.currentStreak + 1
      : lastActive === today ? user.currentStreak
      : 1;
    const streakBonus = lastActive !== today ? Math.min(newStreak * 5, 50) : 0;
    const finalXp = totalXp + streakBonus;
    const newTotalXp = user.totalXp + finalXp;
    const newLevel = Math.floor(newTotalXp / XP_PER_LEVEL) + 1;

    await db.update(usersTable)
      .set({
        totalXp: newTotalXp,
        level: newLevel,
        currentStreak: newStreak,
        longestStreak: Math.max(user.longestStreak, newStreak),
        lastActiveDate: today,
      })
      .where(eq(usersTable.id, userId));

    // Log activity
    await db.insert(activityLogTable).values({
      userId,
      type: "task_completed",
      title: `Listening Quiz: ${sourceTitle}`,
      description: `Scored ${score}/${maxScore} • CEFR ${cefrLevel} • +${finalXp} XP`,
      xpEarned: finalXp,
    });

    // Check badges
    const completedCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(listeningQuizResultsTable)
      .where(eq(listeningQuizResultsTable.userId, userId));
    const totalCompleted = Number(completedCount[0]?.count ?? 0);

    const userBadges = await db
      .select({ ub: userBadgesTable, b: badgesTable })
      .from(userBadgesTable)
      .innerJoin(badgesTable, eq(userBadgesTable.badgeId, badgesTable.id))
      .where(and(eq(userBadgesTable.userId, userId), eq(userBadgesTable.earned, false)));

    for (const { ub, b } of userBadges) {
      const progress = b.category === "streak" ? newStreak : b.category === "milestone" ? totalCompleted : ub.progress;
      const earned = progress >= b.targetValue;
      if (earned || progress !== ub.progress) {
        await db.update(userBadgesTable)
          .set({ progress, earned, earnedAt: earned ? new Date() : null })
          .where(eq(userBadgesTable.id, ub.id));
      }
    }

    res.json({
      xpEarned: finalXp,
      streakBonus,
      newTotalXp,
      newLevel,
      newStreak,
      leveledUp: newLevel > user.level,
    });
  } catch (err) {
    console.error("Award XP error:", err);
    res.status(500).json({ error: "Failed to award XP" });
  }
});

// GET vocabulary
router.get("/vocabulary/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const items = await db
      .select()
      .from(vocabularyItemsTable)
      .where(eq(vocabularyItemsTable.userId, userId))
      .orderBy(desc(vocabularyItemsTable.createdAt));
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch vocabulary" });
  }
});

// POST save vocabulary item
router.post("/vocabulary", async (req, res) => {
  try {
    const { userId = 1, word, definition, context, sourceTitle, difficulty } = req.body;
    const [item] = await db.insert(vocabularyItemsTable).values({
      userId, word, definition, context: context ?? null,
      sourceTitle: sourceTitle ?? null, difficulty: difficulty ?? null,
    }).returning();
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: "Failed to save vocabulary" });
  }
});

export default router;
