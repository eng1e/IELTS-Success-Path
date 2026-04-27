import { Router } from "express";
import { db } from "@workspace/db";
import { vocabularyWordsTable } from "@workspace/db/schema";
import { eq, and, lte, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.get("/vocab/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!userId || isNaN(userId)) {
      res.status(400).json({ error: "Invalid userId" });
      return;
    }
    const words = await db
      .select()
      .from(vocabularyWordsTable)
      .where(eq(vocabularyWordsTable.userId, userId))
      .orderBy(desc(vocabularyWordsTable.createdAt));
    res.json(words);
  } catch (err) {
    console.error("Get vocabulary error:", err);
    res.status(500).json({ error: "Failed to fetch vocabulary" });
  }
});

router.get("/vocab/review/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!userId || isNaN(userId)) {
      res.status(400).json({ error: "Invalid userId" });
      return;
    }
    const now = new Date();
    const words = await db
      .select()
      .from(vocabularyWordsTable)
      .where(
        and(
          eq(vocabularyWordsTable.userId, userId),
          lte(vocabularyWordsTable.nextReview, now)
        )
      )
      .orderBy(vocabularyWordsTable.nextReview)
      .limit(20);
    res.json(words);
  } catch (err) {
    console.error("Get review words error:", err);
    res.status(500).json({ error: "Failed to fetch review words" });
  }
});

router.post("/vocab", async (req, res) => {
  try {
    const { userId, word, meaning: userMeaning } = req.body as {
      userId: number;
      word: string;
      meaning?: string;
    };

    if (!userId || !word?.trim()) {
      res.status(400).json({ error: "userId and word are required" });
      return;
    }

    const prompt = `You are an IELTS vocabulary assistant. Analyze the English word "${word.trim()}" and respond with ONLY valid JSON (no markdown, no explanation).

Return this exact structure:
{
  "word": "${word.trim().toLowerCase()}",
  "meaning": "${userMeaning?.trim() || "generate a clear, concise definition suitable for IELTS learners"}",
  "wordType": "one of: noun, verb, adjective, adverb, preposition, conjunction, pronoun, interjection",
  "cefrLevel": "one of: A1, A2, B1, B2, C1, C2",
  "synonyms": ["synonym1", "synonym2", "synonym3", "synonym4"],
  "exampleSentences": [
    "A natural IELTS-level sentence using ${word.trim()}.",
    "Another example showing ${word.trim()} in academic context.",
    "A third sentence for ${word.trim()} with different context."
  ]
}`;

    let enhanced: {
      word: string;
      meaning: string;
      wordType: string;
      cefrLevel: string;
      synonyms: string[];
      exampleSentences: string[];
    };

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.2",
        max_completion_tokens: 500,
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      enhanced = JSON.parse(raw);
    } catch {
      enhanced = {
        word: word.trim().toLowerCase(),
        meaning: userMeaning?.trim() || "Definition not available",
        wordType: "unknown",
        cefrLevel: "B1",
        synonyms: [],
        exampleSentences: [],
      };
    }

    const now = new Date();
    const [inserted] = await db
      .insert(vocabularyWordsTable)
      .values({
        userId: Number(userId),
        word: enhanced.word,
        meaning: enhanced.meaning,
        wordType: enhanced.wordType,
        cefrLevel: enhanced.cefrLevel,
        synonyms: enhanced.synonyms,
        exampleSentences: enhanced.exampleSentences,
        status: "new",
        easeFactor: 2.5,
        interval: 1,
        nextReview: now,
        reviewCount: 0,
        correctCount: 0,
        streak: 0,
      })
      .returning();

    res.json(inserted);
  } catch (err) {
    console.error("Add vocabulary word error:", err);
    res.status(500).json({ error: "Failed to add word" });
  }
});

router.post("/vocab/:id/review", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { correct } = req.body as { correct: boolean };
    if (!id || isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const [word] = await db
      .select()
      .from(vocabularyWordsTable)
      .where(eq(vocabularyWordsTable.id, id))
      .limit(1);

    if (!word) {
      res.status(404).json({ error: "Word not found" });
      return;
    }

    let { easeFactor, interval, reviewCount, correctCount, streak } = word;

    reviewCount += 1;
    if (correct) {
      correctCount += 1;
      streak += 1;
      easeFactor = Math.min(3.0, easeFactor + 0.1);
      if (interval === 1) interval = 3;
      else if (interval === 3) interval = 7;
      else interval = Math.round(interval * easeFactor);
    } else {
      streak = 0;
      easeFactor = Math.max(1.3, easeFactor - 0.2);
      interval = 1;
    }

    const accuracy = reviewCount > 0 ? correctCount / reviewCount : 0;
    let status: string;
    if (reviewCount === 0) status = "new";
    else if (accuracy < 0.5 || reviewCount < 3) status = "learning";
    else if (accuracy < 0.8 || reviewCount < 7) status = "known";
    else status = "mastered";

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    const [updated] = await db
      .update(vocabularyWordsTable)
      .set({ easeFactor, interval, reviewCount, correctCount, streak, status, nextReview, updatedAt: new Date() })
      .where(eq(vocabularyWordsTable.id, id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error("Review vocabulary error:", err);
    res.status(500).json({ error: "Failed to update review" });
  }
});

router.delete("/vocab/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(vocabularyWordsTable).where(eq(vocabularyWordsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete word" });
  }
});

export default router;
