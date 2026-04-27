import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen, Plus, Trash2, RotateCcw, CheckCircle, XCircle,
  Zap, TrendingUp, Brain, Star, Clock, ChevronDown, ChevronUp,
  Sparkles, Timer, Target, Award,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const USER_ID = 1;

const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
type CefrLevel = typeof CEFR_LEVELS[number];

const CEFR_COLORS: Record<CefrLevel, string> = {
  A1: "#22c55e", A2: "#84cc16", B1: "#3b82f6", B2: "#8b5cf6", C1: "#f59e0b", C2: "#ef4444",
};

const STATUS_LABELS: Record<string, string> = {
  new: "New", learning: "Learning", known: "Known", mastered: "Mastered",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-slate-100 text-slate-700",
  learning: "bg-blue-100 text-blue-700",
  known: "bg-green-100 text-green-700",
  mastered: "bg-amber-100 text-amber-700",
};

interface VocabWord {
  id: number;
  userId: number;
  word: string;
  meaning: string;
  wordType: string;
  cefrLevel: string;
  synonyms: string[];
  exampleSentences: string[];
  status: string;
  easeFactor: number;
  interval: number;
  nextReview: string;
  reviewCount: number;
  correctCount: number;
  streak: number;
  createdAt: string;
}

type Tab = "library" | "flashcard" | "practice" | "progress";

export default function VocabularyPage() {
  const [tab, setTab] = useState<Tab>("library");
  const [words, setWords] = useState<VocabWord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWords = useCallback(async () => {
    try {
      const r = await fetch(`${BASE_URL}/api/vocab/${USER_ID}`);
      const data = await r.json();
      setWords(Array.isArray(data) ? data : []);
    } catch {
      setWords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWords(); }, [fetchWords]);

  const handleDelete = async (id: number) => {
    await fetch(`${BASE_URL}/api/vocab/${id}`, { method: "DELETE" });
    setWords((prev) => prev.filter((w) => w.id !== id));
  };

  const handleReview = async (id: number, correct: boolean) => {
    const r = await fetch(`${BASE_URL}/api/vocab/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correct }),
    });
    const updated = await r.json();
    setWords((prev) => prev.map((w) => (w.id === id ? updated : w)));
    return updated as VocabWord;
  };

  const tabs: { key: Tab; label: string; icon: typeof BookOpen }[] = [
    { key: "library", label: "Library", icon: BookOpen },
    { key: "flashcard", label: "Flashcards", icon: Brain },
    { key: "practice", label: "Practice", icon: Target },
    { key: "progress", label: "Progress", icon: TrendingUp },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-violet-600" />
          Smart Vocabulary
        </h1>
        <p className="text-muted-foreground mt-1">
          Build your IELTS word bank with AI-powered learning and spaced repetition.
        </p>
      </div>

      <div className="flex gap-2 border-b pb-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            data-testid={`tab-${key}`}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
              tab === key
                ? "bg-violet-50 text-violet-700 border-b-2 border-violet-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {key === "library" && words.length > 0 && (
              <span className="ml-1 bg-violet-100 text-violet-700 text-xs rounded-full px-1.5 py-0.5">
                {words.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : tab === "library" ? (
        <LibraryTab words={words} setWords={setWords} onDelete={handleDelete} fetchWords={fetchWords} />
      ) : tab === "flashcard" ? (
        <FlashcardTab words={words} onReview={handleReview} />
      ) : tab === "practice" ? (
        <PracticeTab words={words} />
      ) : (
        <ProgressTab words={words} />
      )}
    </div>
  );
}

function LibraryTab({
  words, setWords, onDelete, fetchWords,
}: {
  words: VocabWord[];
  setWords: React.Dispatch<React.SetStateAction<VocabWord[]>>;
  onDelete: (id: number) => void;
  fetchWords: () => void;
}) {
  const [filter, setFilter] = useState<"all" | CefrLevel>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | string>("all");
  const [addWord, setAddWord] = useState("");
  const [addMeaning, setAddMeaning] = useState("");
  const [adding, setAdding] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filtered = words.filter((w) => {
    const levelOk = filter === "all" || w.cefrLevel === filter;
    const statusOk = statusFilter === "all" || w.status === statusFilter;
    return levelOk && statusOk;
  });

  const handleAdd = async () => {
    if (!addWord.trim()) return;
    setAdding(true);
    try {
      const r = await fetch(`${BASE_URL}/api/vocab`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: USER_ID, word: addWord.trim(), meaning: addMeaning.trim() || undefined }),
      });
      const newWord = await r.json();
      if (newWord?.id) {
        setWords((prev) => [newWord, ...prev]);
        setAddWord("");
        setAddMeaning("");
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-violet-200 bg-violet-50/30">
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="Enter a word (e.g. ephemeral)"
              value={addWord}
              onChange={(e) => setAddWord(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              data-testid="input-add-word"
              className="flex-1"
            />
            <Input
              placeholder="Optional meaning (or leave for AI)"
              value={addMeaning}
              onChange={(e) => setAddMeaning(e.target.value)}
              className="flex-1"
            />
            <Button
              onClick={handleAdd}
              disabled={adding || !addWord.trim()}
              data-testid="button-add-word"
              className="bg-violet-600 hover:bg-violet-700 shrink-0"
            >
              {adding ? (
                <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 animate-spin" /> AI Enhancing...</span>
              ) : (
                <span className="flex items-center gap-2"><Plus className="h-4 w-4" /> Add Word</span>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-violet-500" />
            AI will auto-generate meaning, synonyms, CEFR level, and example sentences.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-muted-foreground">Level:</span>
        {(["all", ...CEFR_LEVELS] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => setFilter(lvl)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              filter === lvl
                ? "bg-violet-600 text-white border-violet-600"
                : "bg-white border-border text-muted-foreground hover:border-violet-400"
            }`}
          >
            {lvl === "all" ? "All" : lvl}
          </button>
        ))}
        <span className="text-sm text-muted-foreground ml-2">Status:</span>
        {(["all", "new", "learning", "known", "mastered"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              statusFilter === s
                ? "bg-slate-700 text-white border-slate-700"
                : "bg-white border-border text-muted-foreground hover:border-slate-400"
            }`}
          >
            {s === "all" ? "All" : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No words yet</p>
          <p className="text-sm mt-1">Add your first word above to start building your vocabulary.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((w) => (
            <WordCard
              key={w.id}
              word={w}
              expanded={expandedId === w.id}
              onToggle={() => setExpandedId(expandedId === w.id ? null : w.id)}
              onDelete={() => onDelete(w.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function WordCard({
  word, expanded, onToggle, onDelete,
}: {
  word: VocabWord;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const accuracy = word.reviewCount > 0 ? Math.round((word.correctCount / word.reviewCount) * 100) : 0;

  return (
    <Card className="overflow-hidden">
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={onToggle}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-base">{word.word}</span>
            <span className="text-xs text-muted-foreground italic">{word.wordType}</span>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
              style={{ backgroundColor: CEFR_COLORS[word.cefrLevel as CefrLevel] ?? "#888" }}
            >
              {word.cefrLevel}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[word.status] ?? ""}`}>
              {STATUS_LABELS[word.status] ?? word.status}
            </span>
            {word.streak > 0 && (
              <span className="text-xs flex items-center gap-0.5 text-amber-600">
                <Zap className="h-3 w-3" /> {word.streak}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5 truncate">{word.meaning}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {word.reviewCount > 0 && (
            <span className="text-xs text-muted-foreground">{accuracy}%</span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="text-muted-foreground hover:text-destructive transition-colors p-1"
            data-testid={`button-delete-word-${word.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t px-4 pb-4 pt-3 space-y-3 bg-muted/10">
          {(word.synonyms as string[]).length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">SYNONYMS</p>
              <div className="flex flex-wrap gap-1.5">
                {(word.synonyms as string[]).map((s) => (
                  <span key={s} className="bg-violet-50 text-violet-700 border border-violet-200 text-xs px-2 py-0.5 rounded-full">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(word.exampleSentences as string[]).length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">EXAMPLE SENTENCES</p>
              <ul className="space-y-1.5">
                {(word.exampleSentences as string[]).map((s, i) => (
                  <li key={i} className="text-sm text-foreground bg-white rounded-lg px-3 py-2 border border-border">
                    <span className="font-medium text-violet-600 mr-1">{i + 1}.</span> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {word.reviewCount > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">MASTERY</p>
              <div className="flex items-center gap-3">
                <Progress value={accuracy} className="h-2 flex-1" />
                <span className="text-xs text-muted-foreground">{word.correctCount}/{word.reviewCount} correct</span>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

type FlashMode = "word-to-meaning" | "meaning-to-word";

function FlashcardTab({ words, onReview }: { words: VocabWord[]; onReview: (id: number, correct: boolean) => Promise<VocabWord> }) {
  const [mode, setMode] = useState<FlashMode>("word-to-meaning");
  const [queue, setQueue] = useState<VocabWord[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [score, setScore] = useState({ correct: 0, incorrect: 0 });
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [sessionDone, setSessionDone] = useState(false);
  const [started, setStarted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startSession = () => {
    const shuffled = [...words].sort(() => Math.random() - 0.5).slice(0, Math.min(15, words.length));
    setQueue(shuffled);
    setCurrentIdx(0);
    setFlipped(false);
    setScore({ correct: 0, incorrect: 0 });
    setStreak(0);
    setTimeLeft(20);
    setSessionDone(false);
    setStarted(true);
  };

  useEffect(() => {
    if (!started || sessionDone || flipped) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          handleAnswer(false);
          return 20;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [currentIdx, started, sessionDone, flipped]);

  const handleFlip = () => {
    clearInterval(timerRef.current!);
    setFlipped(true);
  };

  const handleAnswer = async (correct: boolean) => {
    if (currentIdx >= queue.length) return;
    clearInterval(timerRef.current!);
    const word = queue[currentIdx];
    await onReview(word.id, correct);
    if (correct) {
      setScore((s) => ({ ...s, correct: s.correct + 1 }));
      setStreak((s) => s + 1);
    } else {
      setScore((s) => ({ ...s, incorrect: s.incorrect + 1 }));
      setStreak(0);
    }
    const next = currentIdx + 1;
    if (next >= queue.length) {
      setSessionDone(true);
    } else {
      setCurrentIdx(next);
      setFlipped(false);
      setTimeLeft(20);
    }
  };

  if (words.length === 0) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <Brain className="h-12 w-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">No words to practice yet</p>
        <p className="text-sm mt-1">Add some words in the Library tab first.</p>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="max-w-md mx-auto pt-8 space-y-6">
        <Card>
          <CardHeader><CardTitle>Flashcard Session</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-2">Mode</p>
              <div className="flex gap-2">
                {(["word-to-meaning", "meaning-to-word"] as FlashMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${
                      mode === m ? "bg-violet-600 text-white border-violet-600" : "border-border text-muted-foreground hover:border-violet-400"
                    }`}
                  >
                    {m === "word-to-meaning" ? "Word → Meaning" : "Meaning → Word"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground bg-muted rounded-lg p-3">
              <span>Cards in session</span>
              <span className="font-semibold text-foreground">{Math.min(15, words.length)}</span>
            </div>
            <Button onClick={startSession} className="w-full bg-violet-600 hover:bg-violet-700" data-testid="button-start-flashcard">
              Start Session
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (sessionDone) {
    const total = score.correct + score.incorrect;
    const pct = total > 0 ? Math.round((score.correct / total) * 100) : 0;
    return (
      <div className="max-w-md mx-auto pt-8 space-y-4">
        <Card className="text-center">
          <CardContent className="pt-6 pb-6 space-y-4">
            <Award className="h-12 w-12 mx-auto text-amber-500" />
            <h2 className="text-xl font-bold">Session Complete!</h2>
            <div className="grid grid-cols-3 gap-4 py-2">
              <div><p className="text-2xl font-bold text-green-600">{score.correct}</p><p className="text-xs text-muted-foreground">Correct</p></div>
              <div><p className="text-2xl font-bold text-red-500">{score.incorrect}</p><p className="text-xs text-muted-foreground">Incorrect</p></div>
              <div><p className="text-2xl font-bold text-violet-600">{pct}%</p><p className="text-xs text-muted-foreground">Accuracy</p></div>
            </div>
            <Progress value={pct} className="h-3" />
            <Button onClick={startSession} className="w-full bg-violet-600 hover:bg-violet-700">
              <RotateCcw className="h-4 w-4 mr-2" /> Practice Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const current = queue[currentIdx];
  const front = mode === "word-to-meaning" ? current.word : current.meaning;
  const back = mode === "word-to-meaning" ? current.meaning : current.word;
  const timerPct = (timeLeft / 20) * 100;

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{currentIdx + 1} / {queue.length}</span>
        <div className="flex items-center gap-3">
          {streak >= 2 && <span className="text-amber-600 font-medium flex items-center gap-1"><Zap className="h-4 w-4" />{streak} streak</span>}
          <span className="text-green-600 font-medium">✓ {score.correct}</span>
          <span className="text-red-500 font-medium">✗ {score.incorrect}</span>
        </div>
      </div>

      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${timerPct < 30 ? "bg-red-500" : "bg-violet-500"}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <Card
        className={`min-h-52 flex flex-col items-center justify-center cursor-pointer select-none border-2 transition-all ${
          flipped ? "border-violet-300 bg-violet-50/40" : "border-border hover:border-violet-300"
        }`}
        onClick={!flipped ? handleFlip : undefined}
        data-testid="flashcard"
      >
        <CardContent className="pt-6 pb-6 text-center space-y-3">
          {!flipped ? (
            <>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">
                {mode === "word-to-meaning" ? "Word" : "Meaning"}
              </p>
              <p className="text-3xl font-bold">{front}</p>
              {mode === "word-to-meaning" && (
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: CEFR_COLORS[current.cefrLevel as CefrLevel] ?? "#888" }}
                  >
                    {current.cefrLevel}
                  </span>
                  <span className="text-xs text-muted-foreground italic">{current.wordType}</span>
                </div>
              )}
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-2">
                <Timer className="h-3 w-3" /> {timeLeft}s — tap to reveal
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">
                {mode === "word-to-meaning" ? "Meaning" : "Word"}
              </p>
              <p className="text-xl font-semibold">{back}</p>
              {mode === "meaning-to-word" && (
                <div className="flex flex-wrap justify-center gap-1 mt-2">
                  {(current.synonyms as string[]).slice(0, 3).map((s) => (
                    <span key={s} className="bg-violet-100 text-violet-700 text-xs px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>
              )}
              {mode === "word-to-meaning" && (current.exampleSentences as string[]).length > 0 && (
                <p className="text-sm text-muted-foreground italic mt-2 max-w-xs">
                  "{(current.exampleSentences as string[])[0]}"
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {flipped && (
        <div className="flex gap-3">
          <Button
            onClick={() => handleAnswer(false)}
            variant="outline"
            className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
            data-testid="button-incorrect"
          >
            <XCircle className="h-4 w-4 mr-2" /> Didn't know
          </Button>
          <Button
            onClick={() => handleAnswer(true)}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            data-testid="button-correct"
          >
            <CheckCircle className="h-4 w-4 mr-2" /> Got it!
          </Button>
        </div>
      )}
    </div>
  );
}

function PracticeTab({ words }: { words: VocabWord[] }) {
  const eligibleWords = words.filter((w) => (w.exampleSentences as string[]).length > 0);
  const [challengeWord, setChallengeWord] = useState<VocabWord | null>(null);
  const [sentence, setSentence] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const generateChallenge = useCallback(() => {
    if (eligibleWords.length < 2) return;
    const word = eligibleWords[Math.floor(Math.random() * eligibleWords.length)];
    const sentences = word.exampleSentences as string[];
    const raw = sentences[Math.floor(Math.random() * sentences.length)];
    const blanked = raw.replace(new RegExp(word.word, "gi"), "______");
    const distractors = words
      .filter((w) => w.id !== word.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((w) => w.word);
    const opts = [...distractors, word.word].sort(() => Math.random() - 0.5);
    setChallengeWord(word);
    setSentence(blanked);
    setOptions(opts);
    setSelected(null);
  }, [eligibleWords, words]);

  useEffect(() => { if (eligibleWords.length >= 2) generateChallenge(); }, [eligibleWords.length]);

  const handleSelect = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    setScore((s) => ({
      correct: s.correct + (opt === challengeWord?.word ? 1 : 0),
      total: s.total + 1,
    }));
  };

  if (eligibleWords.length < 2) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <Target className="h-12 w-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">Need at least 2 words with examples</p>
        <p className="text-sm mt-1">Add more words in the Library tab, then come back to practice.</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Fill in the Blank</h2>
        <span className="text-sm text-muted-foreground">
          {score.correct}/{score.total} correct
        </span>
      </div>

      <Card>
        <CardContent className="pt-6 pb-6 space-y-5">
          <p className="text-lg leading-relaxed text-center font-medium">{sentence}</p>
          <div className="grid grid-cols-2 gap-2">
            {options.map((opt) => {
              const isCorrect = opt === challengeWord?.word;
              let cls = "border-border text-foreground hover:border-violet-400";
              if (selected) {
                if (opt === selected && isCorrect) cls = "border-green-500 bg-green-50 text-green-700";
                else if (opt === selected && !isCorrect) cls = "border-red-400 bg-red-50 text-red-700";
                else if (isCorrect) cls = "border-green-400 bg-green-50 text-green-700";
              }
              return (
                <button
                  key={opt}
                  onClick={() => handleSelect(opt)}
                  disabled={!!selected}
                  className={`py-2.5 px-4 rounded-lg border font-medium text-sm transition-colors ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selected && (
            <div className={`rounded-lg p-3 text-sm ${selected === challengeWord?.word ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {selected === challengeWord?.word ? (
                <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4" /> Correct! "{challengeWord?.word}" fits perfectly.</span>
              ) : (
                <span className="flex items-center gap-1.5"><XCircle className="h-4 w-4" /> The correct answer is "<strong>{challengeWord?.word}</strong>".</span>
              )}
            </div>
          )}

          {selected && (
            <Button onClick={generateChallenge} className="w-full bg-violet-600 hover:bg-violet-700">
              Next Challenge →
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProgressTab({ words }: { words: VocabWord[] }) {
  const cefrCounts = CEFR_LEVELS.map((lvl) => ({
    level: lvl,
    count: words.filter((w) => w.cefrLevel === lvl).length,
    fill: CEFR_COLORS[lvl],
  }));

  const statusCounts = ["new", "learning", "known", "mastered"].map((s) => ({
    label: STATUS_LABELS[s],
    count: words.filter((w) => w.status === s).length,
  }));

  const totalReviews = words.reduce((a, w) => a + w.reviewCount, 0);
  const totalCorrect = words.reduce((a, w) => a + w.correctCount, 0);
  const overallAccuracy = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : 0;
  const mastered = words.filter((w) => w.status === "mastered").length;

  const dueNow = words.filter((w) => new Date(w.nextReview) <= new Date()).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Words", value: words.length, icon: BookOpen, color: "text-violet-600" },
          { label: "Mastered", value: mastered, icon: Star, color: "text-amber-500" },
          { label: "Accuracy", value: `${overallAccuracy}%`, icon: TrendingUp, color: "text-green-600" },
          { label: "Due for Review", value: dueNow, icon: Clock, color: "text-blue-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4 text-center">
              <Icon className={`h-5 w-5 mx-auto mb-1 ${color}`} />
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">By CEFR Level</CardTitle></CardHeader>
          <CardContent>
            {words.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-6">No words yet</p>
            ) : (
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cefrCounts} barSize={30}>
                    <XAxis dataKey="level" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip formatter={(v: number) => [v, "Words"]} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {cefrCounts.map((e) => <Cell key={e.level} fill={e.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Learning Status</CardTitle></CardHeader>
          <CardContent className="space-y-3 pt-2">
            {statusCounts.map(({ label, count }) => (
              <div key={label} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{label}</span>
                  <span className="font-medium">{count}</span>
                </div>
                <Progress
                  value={words.length > 0 ? (count / words.length) * 100 : 0}
                  className="h-2"
                />
              </div>
            ))}
            {words.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-4">No words yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
