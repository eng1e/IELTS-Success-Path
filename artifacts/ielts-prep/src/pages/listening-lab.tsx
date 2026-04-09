import { useState, useRef, useEffect, useCallback } from "react";
import {
  Youtube, Upload, Headphones, Loader2, Play, Pause, SkipBack,
  ChevronLeft, CheckCircle, XCircle, BookMarked, Star, Sparkles,
  RefreshCw, FileAudio, AlertCircle, Trophy, Zap, Eye, EyeOff,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const USER_ID = 1;

type Screen = "input" | "loading" | "session";
type SessionPhase = "player" | "quiz" | "results";

interface SourceMeta {
  id?: number;
  videoId?: string;
  title: string;
  thumbnail?: string;
  transcript: string;
  type: "youtube" | "audio";
  cefrLevel?: string;
  sourceUrl?: string;
}

interface QuizQuestion {
  id: string;
  type: "fill_blank" | "mcq";
  text: string;
  answer: string;
  options?: string[];
  explanation: string;
  vocabularyWord?: string;
  connectedSpeechNote?: string | null;
}

interface QuizData {
  cefrLevel: string;
  topicSummary: string;
  questions: QuizQuestion[];
  keyVocabulary: Array<{ word: string; definition: string; context: string; difficulty: string }>;
}

interface RecentSource {
  id: number;
  title: string;
  thumbnail?: string;
  type: string;
  cefrLevel?: string;
  transcript: string;
  videoId?: string;
  createdAt: string;
}

// ── YouTube Player ──────────────────────────────────────────────
function YouTubePlayer({ videoId, speed }: { videoId: string; speed: number }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<any>(null);
  const [playerReady, setPlayerReady] = useState(false);

  useEffect(() => {
    const onReady = () => {
      if ((window as any).YT?.Player) init();
      else (window as any).onYouTubeIframeAPIReady = init;
    };
    const init = () => {
      playerRef.current = new (window as any).YT.Player("yt-player-div", {
        height: "100%", width: "100%", videoId,
        playerVars: { playsinline: 1, enablejsapi: 1, rel: 0 },
        events: { onReady: () => setPlayerReady(true) },
      });
    };
    if ((window as any).YT?.Player) { init(); }
    else {
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
      (window as any).onYouTubeIframeAPIReady = init;
      setTimeout(onReady, 2000);
    }
    return () => { playerRef.current = null; };
  }, [videoId]);

  useEffect(() => {
    if (playerReady && playerRef.current?.setPlaybackRate) {
      playerRef.current.setPlaybackRate(speed);
    }
  }, [speed, playerReady]);

  return (
    <div id="yt-player-div" className="w-full aspect-video rounded-xl overflow-hidden bg-black" />
  );
}

// ── Audio Player ────────────────────────────────────────────────
function AudioPlayerPanel({ src, speed }: { src: string; speed: number }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.onloadedmetadata = () => setDuration(audio.duration);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onended = () => setPlaying(false);
    return () => { audio.pause(); };
  }, [src]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
    setPlaying(!playing);
  };
  const restart = () => { if (audioRef.current) { audioRef.current.currentTime = 0; setCurrentTime(0); } };
  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    if (audioRef.current) audioRef.current.currentTime = t;
    setCurrentTime(t);
  };
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="rounded-xl bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border p-6 space-y-4">
      <div className="flex items-center gap-3">
        <FileAudio className="h-8 w-8 text-purple-500" />
        <div>
          <p className="font-semibold text-sm">Audio File</p>
          <p className="text-xs text-muted-foreground">Playback speed: {speed}×</p>
        </div>
      </div>
      <input type="range" min={0} max={duration || 100} value={currentTime} onChange={seek}
        className="w-full h-2 accent-purple-600 cursor-pointer" />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{fmt(currentTime)}</span><span>{fmt(duration)}</span>
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" variant="ghost" onClick={restart}><SkipBack className="h-4 w-4" /></Button>
        <Button onClick={toggle} className="gap-2">
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? "Pause" : "Play"}
        </Button>
      </div>
    </div>
  );
}

// ── Fill Blank Renderer ──────────────────────────────────────────
function FillBlankInput({ question, value, onChange, submitted, correct }: {
  question: QuizQuestion;
  value: string;
  onChange: (v: string) => void;
  submitted: boolean;
  correct?: boolean;
}) {
  const parts = question.text.split("_____");
  return (
    <div className="flex flex-wrap items-center gap-1 text-sm leading-loose">
      {parts.map((part, i) => (
        <span key={i}>
          <span>{part}</span>
          {i < parts.length - 1 && (
            submitted ? (
              <span className={`inline-block px-2 py-0.5 rounded font-semibold mx-1 border ${correct ? "bg-green-100 text-green-700 border-green-300" : "bg-red-100 text-red-700 border-red-300"}`}>
                {value || "(blank)"}
              </span>
            ) : (
              <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="inline-block w-28 border-b-2 border-primary bg-transparent px-1 text-center outline-none focus:border-primary font-medium text-primary mx-1"
                placeholder="___"
              />
            )
          )}
        </span>
      ))}
    </div>
  );
}

// ── Score Ring ──────────────────────────────────────────────────
function ScoreRing({ score, max }: { score: number; max: number }) {
  const pct = max > 0 ? score / max : 0;
  const r = 44;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const color = pct >= 0.8 ? "#22c55e" : pct >= 0.6 ? "#f59e0b" : "#3b82f6";
  return (
    <svg width="110" height="110" viewBox="0 0 110 110">
      <circle cx="55" cy="55" r={r} fill="none" stroke="#e5e7eb" strokeWidth="9" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="9"
        strokeLinecap="round" strokeDasharray={`${dash} ${circ}`}
        strokeDashoffset={circ * 0.25} style={{ transition: "stroke-dasharray 1s ease" }} />
      <text x="55" y="50" textAnchor="middle" fontSize="22" fontWeight="bold" fill={color}>{score}/{max}</text>
      <text x="55" y="65" textAnchor="middle" fontSize="10" fill="#6b7280">{Math.round(pct * 100)}%</text>
    </svg>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function ListeningLabPage() {
  const { toast } = useToast();
  const [screen, setScreen] = useState<Screen>("input");
  const [sessionPhase, setSessionPhase] = useState<SessionPhase>("player");
  const [loadingMsg, setLoadingMsg] = useState("Processing...");
  const [activeSource, setActiveSource] = useState<SourceMeta | null>(null);
  const [audioBlob, setAudioBlob] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [xpResult, setXpResult] = useState<{ xpEarned: number; newStreak: number; leveledUp: boolean } | null>(null);
  const [speed, setSpeed] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const [recentSources, setRecentSources] = useState<RecentSource[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [youtubeInput, setYoutubeInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSources();
  }, []);

  const loadSources = async () => {
    setSourcesLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/listening/sources/${USER_ID}`);
      setRecentSources(await res.json());
    } catch { setRecentSources([]); }
    finally { setSourcesLoading(false); }
  };

  const startSessionFromSource = async (source: SourceMeta) => {
    setActiveSource(source);
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);
    setXpResult(null);
    setSpeed(1);
    setShowTranscript(false);
    setSessionPhase("player");
    setScreen("session");
  };

  const handleYouTubeSubmit = async () => {
    if (!youtubeInput.trim()) return;
    setUrlError(null);
    setLoadingMsg("Fetching YouTube transcript...");
    setScreen("loading");
    try {
      const res = await fetch(`${BASE_URL}/api/listening/fetch-youtube`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setScreen("input"); setUrlError(data.error || "Failed to fetch"); return; }

      // Save source
      const saveRes = await fetch(`${BASE_URL}/api/listening/sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId: USER_ID, sourceUrl: youtubeInput.trim() }),
      });
      const saved = await saveRes.json();
      setYoutubeInput("");
      await startSessionFromSource({ ...data, id: saved.id });
      loadSources();
    } catch {
      setScreen("input");
      setUrlError("Failed to connect. Please try again.");
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    if (!["audio/mpeg", "audio/wav", "audio/mp4", "audio/x-m4a", "audio/ogg"].includes(file.type) && !file.name.match(/\.(mp3|wav|m4a|ogg)$/i)) {
      toast({ title: "Unsupported file", description: "Please upload an MP3, WAV, or M4A file", variant: "destructive" });
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    setAudioBlob(blobUrl);
    setLoadingMsg("Transcribing audio with Whisper AI...");
    setScreen("loading");
    try {
      const formData = new FormData();
      formData.append("audio", file);
      formData.append("title", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch(`${BASE_URL}/api/listening/transcribe-audio`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) { setScreen("input"); toast({ title: "Transcription failed", description: data.error, variant: "destructive" }); return; }

      const saveRes = await fetch(`${BASE_URL}/api/listening/sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId: USER_ID }),
      });
      const saved = await saveRes.json();
      await startSessionFromSource({ ...data, id: saved.id });
      loadSources();
    } catch {
      setScreen("input");
      toast({ title: "Upload failed", description: "Please try again", variant: "destructive" });
    }
  };

  const generateQuiz = async () => {
    if (!activeSource) return;
    setQuizLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/ai/listening-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: activeSource.transcript, title: activeSource.title }),
      });
      const data: QuizData = await res.json();
      if (!res.ok || !data.questions) throw new Error("Quiz generation failed");
      setQuiz(data);
      setAnswers({});
      setSubmitted(false);
      setSessionPhase("quiz");

      // Update source CEFR level
      if (activeSource.id && data.cefrLevel) {
        setActiveSource((s) => s ? { ...s, cefrLevel: data.cefrLevel } : s);
      }
    } catch {
      toast({ title: "Quiz generation failed", description: "Please try again", variant: "destructive" });
    } finally {
      setQuizLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz || !activeSource) return;
    setSubmitted(true);

    const correct = quiz.questions.filter((q) => {
      const userAns = answers[q.id]?.trim().toLowerCase() ?? "";
      const correctAns = q.answer.trim().toLowerCase();
      if (q.type === "fill_blank") return userAns === correctAns || correctAns.includes(userAns) || userAns.includes(correctAns);
      return userAns === correctAns;
    });
    const score = correct.length;
    const maxScore = quiz.questions.length;

    try {
      const xpRes = await fetch(`${BASE_URL}/api/listening/award-xp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: USER_ID, score, maxScore,
          sourceTitle: activeSource.title,
          cefrLevel: quiz.cefrLevel,
          sourceId: activeSource.id,
          answers: quiz.questions.map((q) => ({ qId: q.id, userAnswer: answers[q.id] ?? "", correct: correct.includes(q) })),
        }),
      });
      const xpData = await xpRes.json();
      setXpResult(xpData);
      toast({
        title: `+${xpData.xpEarned} XP earned! ${xpData.leveledUp ? "🎉 Level up!" : ""}`,
        description: `Score: ${score}/${maxScore} • ${quiz.cefrLevel} level content`,
      });
    } catch {
      setXpResult({ xpEarned: 10, newStreak: 1, leveledUp: false });
    }
    setSessionPhase("results");
  };

  const saveVocabWord = async (word: string, definition: string, context: string, difficulty: string) => {
    if (savedWords.has(word)) return;
    try {
      await fetch(`${BASE_URL}/api/vocabulary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: USER_ID, word, definition, context, sourceTitle: activeSource?.title, difficulty }),
      });
      setSavedWords((s) => new Set([...s, word]));
      toast({ title: `"${word}" saved to vocabulary!`, description: "Find it in your vocabulary list" });
    } catch {
      toast({ title: "Could not save word", variant: "destructive" });
    }
  };

  const getScore = useCallback(() => {
    if (!quiz) return { score: 0, max: 0 };
    const correct = quiz.questions.filter((q) => {
      const userAns = answers[q.id]?.trim().toLowerCase() ?? "";
      const correctAns = q.answer.trim().toLowerCase();
      if (q.type === "fill_blank") return userAns === correctAns || correctAns.includes(userAns) || userAns.includes(correctAns);
      return userAns === correctAns;
    });
    return { score: correct.length, max: quiz.questions.length };
  }, [quiz, answers]);

  const cefrColors: Record<string, string> = {
    A1: "bg-slate-100 text-slate-700", A2: "bg-blue-100 text-blue-700",
    B1: "bg-green-100 text-green-700", B2: "bg-amber-100 text-amber-700",
    C1: "bg-orange-100 text-orange-700", C2: "bg-red-100 text-red-700",
  };

  // ── Screen: Input ──────────────────────────────────────────────
  if (screen === "input") {
    return (
      <div className="space-y-8 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Listening Lab</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Add any YouTube video or audio file — AI generates IELTS quizzes instantly from the transcript.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* YouTube Input */}
          <div className="border rounded-xl p-5 bg-card space-y-3">
            <div className="flex items-center gap-2">
              <Youtube className="h-5 w-5 text-red-500" />
              <h2 className="font-semibold">YouTube URL</h2>
            </div>
            <p className="text-xs text-muted-foreground">Paste any YouTube video link — AI extracts the transcript automatically.</p>
            <div className="flex gap-2">
              <Input
                value={youtubeInput}
                onChange={(e) => { setYoutubeInput(e.target.value); setUrlError(null); }}
                onKeyDown={(e) => e.key === "Enter" && handleYouTubeSubmit()}
                placeholder="https://youtube.com/watch?v=..."
                className="flex-1"
              />
              <Button onClick={handleYouTubeSubmit} disabled={!youtubeInput.trim()} className="shrink-0">
                <Headphones className="h-4 w-4" />
              </Button>
            </div>
            {urlError && (
              <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 rounded-lg p-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {urlError}
              </div>
            )}
            <p className="text-xs text-muted-foreground">⚡ Works best with videos that have English captions enabled</p>
          </div>

          {/* File Upload */}
          <div
            className="border-2 border-dashed rounded-xl p-5 bg-card space-y-3 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors group"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) handleFileUpload(file); }}
          >
            <div className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-purple-500" />
              <h2 className="font-semibold">Upload Audio File</h2>
            </div>
            <p className="text-xs text-muted-foreground">MP3, WAV, or M4A — Whisper AI transcribes your audio (up to 25 MB).</p>
            <div className="flex items-center justify-center py-4 rounded-lg bg-muted/40 group-hover:bg-muted/60 transition-colors">
              <div className="text-center">
                <FileAudio className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Click to browse or drag & drop</p>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept=".mp3,.wav,.m4a,.ogg" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }} />
          </div>
        </div>

        {/* Recent Sources */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent Sources</h2>
            {recentSources.length > 0 && (
              <Button variant="ghost" size="sm" className="text-muted-foreground text-xs gap-1" onClick={loadSources}>
                <RefreshCw className="h-3 w-3" /> Refresh
              </Button>
            )}
          </div>

          {sourcesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : recentSources.length === 0 ? (
            <div className="text-center py-12 border rounded-xl bg-card">
              <Headphones className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No sources yet</p>
              <p className="text-sm text-muted-foreground mt-1">Add a YouTube video or upload an audio file to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {recentSources.map((source) => (
                <button
                  key={source.id}
                  onClick={() => startSessionFromSource({
                    id: source.id,
                    videoId: source.videoId,
                    title: source.title,
                    thumbnail: source.thumbnail,
                    transcript: source.transcript,
                    type: source.type as "youtube" | "audio",
                    cefrLevel: source.cefrLevel ?? undefined,
                  })}
                  className="border rounded-xl overflow-hidden text-left hover:shadow-md hover:border-primary/50 transition-all group"
                >
                  <div className="aspect-video bg-muted relative overflow-hidden">
                    {source.thumbnail ? (
                      <img src={source.thumbnail} alt={source.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FileAudio className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                    <div className="absolute top-2 left-2">
                      {source.cefrLevel && (
                        <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${cefrColors[source.cefrLevel] ?? "bg-gray-100 text-gray-700"}`}>
                          {source.cefrLevel}
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-2 right-2">
                      {source.type === "youtube"
                        ? <Youtube className="h-4 w-4 text-white drop-shadow" />
                        : <FileAudio className="h-4 w-4 text-white drop-shadow" />}
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium line-clamp-2 leading-tight">{source.title}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Screen: Loading ────────────────────────────────────────────
  if (screen === "loading") {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-6">
        <div className="relative">
          <div className="h-16 w-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <Headphones className="h-6 w-6 text-primary absolute inset-0 m-auto" />
        </div>
        <div className="text-center">
          <p className="font-semibold">{loadingMsg}</p>
          <p className="text-sm text-muted-foreground mt-1">This may take 10-30 seconds...</p>
        </div>
      </div>
    );
  }

  // ── Screen: Session ────────────────────────────────────────────
  if (!activeSource) { setScreen("input"); return null; }

  const { score: currentScore, max: currentMax } = getScore();

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="sm" onClick={() => setScreen("input")} className="text-muted-foreground gap-1 shrink-0">
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold truncate">{activeSource.title}</h1>
            {(quiz?.cefrLevel || activeSource.cefrLevel) && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${cefrColors[quiz?.cefrLevel ?? activeSource.cefrLevel ?? "B1"] ?? ""}`}>
                {quiz?.cefrLevel ?? activeSource.cefrLevel}
              </span>
            )}
          </div>
          {quiz?.topicSummary && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{quiz.topicSummary}</p>}
        </div>
        {/* Speed Control */}
        <div className="flex items-center gap-1 shrink-0">
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`text-xs px-2 py-1 rounded-lg font-semibold transition-colors ${speed === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* Phase Tabs */}
      <div className="flex gap-2 border-b pb-3">
        {(["player", "quiz", "results"] as const).map((phase) => (
          <button
            key={phase}
            onClick={() => { if (phase === "quiz" && !quiz) return; if (phase === "results" && !submitted) return; setSessionPhase(phase); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              sessionPhase === phase ? "bg-primary text-primary-foreground" :
              (phase === "quiz" && !quiz) || (phase === "results" && !submitted)
                ? "text-muted-foreground/40 cursor-not-allowed"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {phase === "player" ? "🎧 Listen" : phase === "quiz" ? "📝 Quiz" : "🏆 Results"}
          </button>
        ))}
      </div>

      {/* Phase: Player */}
      {sessionPhase === "player" && (
        <div className="grid md:grid-cols-5 gap-5">
          <div className="md:col-span-3 space-y-4">
            {activeSource.type === "youtube" && activeSource.videoId ? (
              <YouTubePlayer videoId={activeSource.videoId} speed={speed} />
            ) : audioBlob ? (
              <AudioPlayerPanel src={audioBlob} speed={speed} />
            ) : (
              <div className="aspect-video rounded-xl bg-muted flex items-center justify-center">
                <div className="text-center">
                  <FileAudio className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Audio source not available for preview</p>
                </div>
              </div>
            )}

            <Button
              onClick={generateQuiz}
              disabled={quizLoading}
              className="w-full gap-2"
              size="lg"
            >
              {quizLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {quizLoading ? "Generating IELTS Quiz..." : "Generate AI Quiz from Transcript"}
            </Button>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Transcript</h3>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setShowTranscript(!showTranscript)}>
                {showTranscript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showTranscript ? "Hide" : "Show"}
              </Button>
            </div>
            {showTranscript ? (
              <div className="border rounded-xl p-4 bg-card max-h-80 overflow-y-auto text-sm leading-relaxed text-muted-foreground">
                {activeSource.transcript}
              </div>
            ) : (
              <div className="border rounded-xl p-4 bg-muted/30 text-center py-8">
                <Eye className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Click "Show" to reveal the transcript</p>
                <p className="text-xs text-muted-foreground mt-1">(Try the quiz without reading first!)</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phase: Quiz */}
      {sessionPhase === "quiz" && quiz && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-5 gap-5">
            {/* Left: Player */}
            <div className="md:col-span-2 space-y-3">
              {activeSource.type === "youtube" && activeSource.videoId ? (
                <YouTubePlayer videoId={activeSource.videoId} speed={speed} />
              ) : audioBlob ? (
                <AudioPlayerPanel src={audioBlob} speed={speed} />
              ) : null}
              <div className="border rounded-xl p-3 bg-card space-y-2 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">Tips for this quiz:</p>
                <p>• Listen carefully for fill-in-the-blank words</p>
                <p>• Pay attention to connective language</p>
                <p>• For MCQs, eliminate the obviously wrong options</p>
              </div>
            </div>

            {/* Right: Questions */}
            <div className="md:col-span-3 space-y-5">
              {quiz.questions.map((q, i) => {
                const userAns = answers[q.id] ?? "";
                const correctAns = q.answer.trim().toLowerCase();
                const isCorrect = submitted && (
                  q.type === "fill_blank"
                    ? userAns.trim().toLowerCase() === correctAns || correctAns.includes(userAns.trim().toLowerCase()) || userAns.trim().toLowerCase().includes(correctAns)
                    : userAns.trim().toLowerCase() === correctAns
                );
                const isWrong = submitted && !isCorrect;

                return (
                  <div key={q.id} className={`border rounded-xl p-4 space-y-3 transition-colors ${
                    submitted ? isCorrect ? "border-green-200 bg-green-50/50 dark:bg-green-950/10" : "border-red-200 bg-red-50/50 dark:bg-red-950/10" : "bg-card"
                  }`}>
                    <div className="flex items-start gap-2">
                      <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-semibold ${q.type === "fill_blank" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}>
                        {q.type === "fill_blank" ? "Fill Blank" : "MCQ"}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">Q{i + 1}</span>
                      {submitted && (isCorrect ? <CheckCircle className="h-4 w-4 text-green-500 ml-auto shrink-0" /> : <XCircle className="h-4 w-4 text-red-500 ml-auto shrink-0" />)}
                    </div>

                    {q.type === "fill_blank" ? (
                      <FillBlankInput question={q} value={userAns} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} submitted={submitted} correct={isCorrect} />
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">{q.text}</p>
                        <div className="space-y-1.5">
                          {q.options?.map((opt) => {
                            const isSelected = userAns === opt;
                            const isCorrectOpt = submitted && opt.trim().toLowerCase() === correctAns;
                            return (
                              <button
                                key={opt}
                                onClick={() => !submitted && setAnswers((a) => ({ ...a, [q.id]: opt }))}
                                disabled={submitted}
                                className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-colors ${
                                  submitted
                                    ? isCorrectOpt ? "border-green-400 bg-green-100 text-green-800 font-medium"
                                      : isSelected ? "border-red-400 bg-red-100 text-red-800"
                                      : "border-transparent bg-muted/30 text-muted-foreground"
                                    : isSelected ? "border-primary bg-primary/10 font-medium text-primary"
                                      : "border-border hover:border-primary/50 hover:bg-muted/50"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {submitted && (
                      <div className="space-y-1.5 pt-1 border-t">
                        {isWrong && (
                          <p className="text-xs text-green-700 font-medium">✓ Correct answer: <span className="font-bold">{q.answer}</span></p>
                        )}
                        <p className="text-xs text-muted-foreground">{q.explanation}</p>
                        {q.connectedSpeechNote && (
                          <div className="flex items-start gap-1.5 text-xs text-blue-700 bg-blue-50 rounded-lg px-2 py-1.5">
                            <span>🔊</span>
                            <span><strong>Pronunciation tip:</strong> {q.connectedSpeechNote}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!submitted ? (
                <Button
                  onClick={submitQuiz}
                  className="w-full gap-2"
                  size="lg"
                  disabled={Object.keys(answers).length < quiz.questions.length}
                >
                  <Trophy className="h-4 w-4" />
                  Submit Quiz ({Object.keys(answers).length}/{quiz.questions.length} answered)
                </Button>
              ) : (
                <Button onClick={() => setSessionPhase("results")} className="w-full gap-2" size="lg" variant="outline">
                  <Star className="h-4 w-4" />
                  View Full Results
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Phase: Results */}
      {sessionPhase === "results" && quiz && submitted && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
          {/* Score summary */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="border rounded-xl p-5 bg-gradient-to-br from-primary/5 to-primary/10 flex flex-col items-center gap-2">
              <ScoreRing score={currentScore} max={currentMax} />
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${cefrColors[quiz.cefrLevel] ?? ""}`}>
                {quiz.cefrLevel} Content
              </span>
            </div>
            {xpResult && (
              <div className="border rounded-xl p-5 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20 flex flex-col items-center justify-center gap-2 text-center">
                <Zap className="h-8 w-8 text-amber-500" />
                <p className="text-3xl font-bold text-amber-600">+{xpResult.xpEarned}</p>
                <p className="text-xs text-muted-foreground">XP Earned</p>
                {xpResult.leveledUp && <Badge className="bg-amber-500">Level Up!</Badge>}
                <p className="text-xs text-muted-foreground">🔥 Streak: {xpResult.newStreak} day{xpResult.newStreak !== 1 ? "s" : ""}</p>
              </div>
            )}
            <div className="border rounded-xl p-5 bg-card flex flex-col justify-center gap-3">
              <h3 className="font-semibold text-sm">Performance</h3>
              <div className="space-y-2">
                {quiz.questions.map((q, i) => {
                  const uAns = answers[q.id]?.trim().toLowerCase() ?? "";
                  const cAns = q.answer.trim().toLowerCase();
                  const ok = q.type === "fill_blank" ? uAns === cAns || cAns.includes(uAns) || uAns.includes(cAns) : uAns === cAns;
                  return (
                    <div key={q.id} className="flex items-center gap-2 text-xs">
                      {ok ? <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />}
                      <span className="text-muted-foreground">Q{i + 1}: {q.type === "fill_blank" ? "Fill Blank" : "MCQ"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Key Vocabulary */}
          {quiz.keyVocabulary.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-primary" />
                <h3 className="font-semibold">Key Vocabulary — Save to Your Word Bank</h3>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {quiz.keyVocabulary.map((vocab) => (
                  <div key={vocab.word} className="border rounded-xl p-4 bg-card flex items-start gap-3">
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{vocab.word}</span>
                        {vocab.difficulty && (
                          <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${cefrColors[vocab.difficulty] ?? "bg-gray-100 text-gray-700"}`}>
                            {vocab.difficulty}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{vocab.definition}</p>
                      <p className="text-xs italic text-muted-foreground/80 line-clamp-1">"{vocab.context}"</p>
                    </div>
                    <Button
                      size="sm"
                      variant={savedWords.has(vocab.word) ? "secondary" : "outline"}
                      className="shrink-0 h-8 gap-1 text-xs"
                      onClick={() => saveVocabWord(vocab.word, vocab.definition, vocab.context, vocab.difficulty)}
                      disabled={savedWords.has(vocab.word)}
                    >
                      {savedWords.has(vocab.word) ? <><CheckCircle className="h-3 w-3" /> Saved</> : <><Plus className="h-3 w-3" /> Save</>}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 flex-wrap pt-2">
            <Button onClick={() => { setQuiz(null); setAnswers({}); setSubmitted(false); setSessionPhase("player"); generateQuiz(); }} className="gap-2">
              <RefreshCw className="h-4 w-4" /> New Quiz
            </Button>
            <Button variant="outline" onClick={() => setScreen("input")} className="gap-2">
              <Plus className="h-4 w-4" /> New Source
            </Button>
            <Button variant="ghost" onClick={() => setSessionPhase("quiz")} className="gap-2 text-muted-foreground">
              Review Answers
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
