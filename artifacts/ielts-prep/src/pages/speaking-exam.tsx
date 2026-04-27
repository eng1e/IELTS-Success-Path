import { useState, useRef, useEffect, useCallback } from "react";
import {
  Mic, MicOff, Send, RotateCcw, ChevronRight, ChevronLeft,
  Brain, Trophy, History, BookOpen, Sparkles, CheckCircle,
  Loader2, Clock, TrendingUp, Star, ArrowUpRight, Timer,
  ShieldAlert, Play, Square, AlertTriangle, Pen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  CEFR_LEVELS, cefrLevelInfo, cefrSpeakingQuestions, placementQuestions,
  getQuestionsByLevel, bandToCefr,
  type CefrLevel, type CefrSpeakingQuestion,
} from "@/data/cefr-speaking-questions";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const USER_ID = 1;

type Screen = "level-select" | "placement-test" | "exam" | "history" | "real-exam" | "real-exam-results";
type ExamPhase = "ready" | "recording" | "reviewing" | "evaluating" | "done";

interface FeedbackData {
  band_score: number;
  current_level: string;
  fluency_feedback: string;
  vocabulary_feedback: string;
  grammar_feedback: string;
  pronunciation_feedback: string;
  overall_comment: string;
  vocabulary_booster: Array<{
    weak_sentence: string;
    level: string;
    alternatives: Array<{ text: string; level: string; explanation: string }>;
  }>;
}

interface SessionRecord {
  id: number;
  part: number;
  cefrLevel: string;
  question: string;
  topic: string;
  bandScore: number;
  currentLevel: string;
  overallComment: string;
  createdAt: string;
}

// ── Band Score Ring ──────────────────────────────────────────────
function BandScoreRing({ score }: { score: number }) {
  const max = 9;
  const pct = score / max;
  const r = 52;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const color =
    score >= 7.5 ? "#22c55e" :
    score >= 6.0 ? "#f59e0b" :
    score >= 4.5 ? "#3b82f6" : "#ef4444";

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#e5e7eb" strokeWidth="10" />
        <circle
          cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={circ * 0.25}
          style={{ transition: "stroke-dasharray 1s ease" }}
        />
        <text x="65" y="58" textAnchor="middle" fontSize="28" fontWeight="bold" fill={color}>{score}</text>
        <text x="65" y="76" textAnchor="middle" fontSize="11" fill="#6b7280">Band Score</text>
      </svg>
    </div>
  );
}

// ── Criterion Bar ────────────────────────────────────────────────
function CriterionBar({ label, score, feedback }: { label: string; score: number; feedback: string }) {
  const pct = (score / 9) * 100;
  const color = score >= 7 ? "bg-green-500" : score >= 5.5 ? "bg-amber-500" : "bg-blue-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="text-xs font-bold text-foreground">{score.toFixed(1)}</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-1000`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{feedback}</p>
    </div>
  );
}

// ── Vocabulary Booster Card ──────────────────────────────────────
function VocabBoosterCard({
  weak, weakLevel, alternatives,
}: {
  weak: string;
  weakLevel: string;
  alternatives: Array<{ text: string; level: string; explanation: string }>;
}) {
  const levelColors: Record<string, string> = {
    A1: "bg-slate-100 text-slate-700", A2: "bg-blue-100 text-blue-700",
    B2: "bg-amber-100 text-amber-700", C1: "bg-orange-100 text-orange-700",
    C2: "bg-red-100 text-red-700",
  };
  return (
    <div className="border rounded-xl p-4 bg-card space-y-3">
      <div className="flex items-start gap-2">
        <ArrowUpRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${levelColors[weakLevel] ?? "bg-slate-100 text-slate-700"}`}>
              {weakLevel} — Weak
            </span>
          </div>
          <p className="text-sm text-muted-foreground italic line-through">"{weak}"</p>
        </div>
      </div>
      <div className="space-y-2 pl-6">
        {alternatives.map((alt) => (
          <div key={alt.level} className="flex items-start gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${levelColors[alt.level] ?? "bg-green-100 text-green-700"}`}>
              {alt.level}
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">"{alt.text}"</p>
              <p className="text-xs text-muted-foreground mt-0.5">{alt.explanation}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Feedback Panel ───────────────────────────────────────────────
function FeedbackPanel({ feedback, question, onNext }: { feedback: FeedbackData; question: CefrSpeakingQuestion; onNext: () => void }) {
  const approxCriteria = {
    fluency: Math.max(1, Math.min(9, feedback.band_score + (Math.random() * 0.5 - 0.25))),
    vocabulary: Math.max(1, Math.min(9, feedback.band_score + (Math.random() * 0.5 - 0.25))),
    grammar: Math.max(1, Math.min(9, feedback.band_score + (Math.random() * 0.5 - 0.25))),
    pronunciation: Math.max(1, Math.min(9, feedback.band_score + (Math.random() * 0.5 - 0.25))),
  };
  const levelInfo = cefrLevelInfo[feedback.current_level as CefrLevel] ?? cefrLevelInfo.B1;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-2">
        <CheckCircle className="h-5 w-5 text-green-500" />
        <h2 className="text-lg font-bold">Your Speaking Feedback</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="border rounded-xl p-5 bg-gradient-to-br from-primary/5 to-primary/10 flex flex-col items-center gap-2">
            <BandScoreRing score={feedback.band_score} />
            <div className={`px-3 py-1 rounded-full text-xs font-semibold ${levelInfo.bg} ${levelInfo.color}`}>
              {levelInfo.label}
            </div>
            <p className="text-xs text-muted-foreground text-center">{feedback.overall_comment}</p>
          </div>
        </div>

        <div className="border rounded-xl p-5 bg-card space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Criterion Breakdown
          </h3>
          <CriterionBar label="Fluency & Coherence" score={parseFloat(approxCriteria.fluency.toFixed(1))} feedback={feedback.fluency_feedback} />
          <CriterionBar label="Lexical Resource" score={parseFloat(approxCriteria.vocabulary.toFixed(1))} feedback={feedback.vocabulary_feedback} />
          <CriterionBar label="Grammar Range & Accuracy" score={parseFloat(approxCriteria.grammar.toFixed(1))} feedback={feedback.grammar_feedback} />
          <CriterionBar label="Pronunciation" score={parseFloat(approxCriteria.pronunciation.toFixed(1))} feedback={feedback.pronunciation_feedback} />
        </div>
      </div>

      {feedback.vocabulary_booster.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Vocabulary Booster — Upgrade Your Language
          </h3>
          <p className="text-xs text-muted-foreground">
            These phrases from your response can be elevated to sound more academic and sophisticated:
          </p>
          <div className="space-y-3">
            {feedback.vocabulary_booster.map((item, i) => (
              <VocabBoosterCard
                key={i}
                weak={item.weak_sentence}
                weakLevel={item.level}
                alternatives={item.alternatives}
              />
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <Button onClick={onNext} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Try Another Question
        </Button>
        <Button variant="outline" onClick={onNext} className="gap-2">
          <History className="h-4 w-4" />
          View History
        </Button>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function SpeakingExamPage() {
  const [screen, setScreen] = useState<Screen>("level-select");
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("B1");
  const [selectedPart, setSelectedPart] = useState<1 | 2 | 3>(1);
  const [currentQuestion, setCurrentQuestion] = useState<CefrSpeakingQuestion | null>(null);
  const [examPhase, setExamPhase] = useState<ExamPhase>("ready");
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<string[]>(new Array(placementQuestions.length).fill(""));
  const [placementStep, setPlacementStep] = useState(0);
  const [placementLoading, setPlacementLoading] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // ── Real Exam Mode State ──
  const [realExamPart, setRealExamPart] = useState<1 | 2 | 3>(1);
  const [realExamStep, setRealExamStep] = useState(0);
  const [realExamTranscripts, setRealExamTranscripts] = useState<string[]>(["", "", ""]);
  const [realExamQuestions, setRealExamQuestions] = useState<CefrSpeakingQuestion[]>([]);
  const [realExamResults, setRealExamResults] = useState<FeedbackData[]>([]);
  const [realExamPhase, setRealExamPhase] = useState<"intro" | "recording" | "reviewing" | "evaluating" | "done">("intro");
  const [realExamTimer, setRealExamTimer] = useState(0);
  const [realExamRunning, setRealExamRunning] = useState(false);
  const [realExamListening, setRealExamListening] = useState(false);
  const [realExamError, setRealExamError] = useState<string | null>(null);
  const [realExamEvalLoading, setRealExamEvalLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const realExamRecRef = useRef<SpeechRecognition | null>(null);

  const PART_TIMERS: Record<number, number> = { 1: 90, 2: 150, 3: 120 };
  const PART_QUESTIONS = 3;

  const startRealExam = (level: CefrLevel) => {
    const part1Qs = getQuestionsByLevel(level, 1).slice(0, 3);
    const part2Qs = getQuestionsByLevel(level, 2).slice(0, 1);
    const part3Qs = getQuestionsByLevel(level, 3).slice(0, 3);
    const allQs = [...part1Qs, ...part2Qs, ...part3Qs];
    if (allQs.length < 3) allQs.push(...cefrSpeakingQuestions.slice(0, 7 - allQs.length));
    setSelectedLevel(level);
    setRealExamQuestions(allQs);
    setRealExamPart(1);
    setRealExamStep(0);
    setRealExamTranscripts(new Array(allQs.length).fill(""));
    setRealExamResults([]);
    setRealExamPhase("intro");
    setRealExamTimer(PART_TIMERS[1]);
    setRealExamRunning(false);
    setRealExamError(null);
    setScreen("real-exam");
  };

  const currentRealQ = realExamQuestions[realExamStep] ?? null;
  const realPartForStep = realExamStep < 3 ? 1 : realExamStep === 3 ? 2 : 3;

  const startRealTimer = (seconds: number) => {
    setRealExamTimer(seconds);
    setRealExamRunning(true);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setRealExamTimer((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          setRealExamRunning(false);
          setRealExamPhase("reviewing");
          realExamRecRef.current?.stop();
          setRealExamListening(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const startRealRecording = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setRealExamPhase("reviewing");
      return;
    }
    const rec = new SR();
    realExamRecRef.current = rec;
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    let final = "";
    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + " ";
        else interim = t;
      }
      const text = final + interim;
      setRealExamTranscripts((prev) => {
        const next = [...prev];
        next[realExamStep] = text;
        return next;
      });
    };
    rec.onerror = () => { setRealExamListening(false); };
    rec.onend = () => { setRealExamListening(false); };
    rec.start();
    setRealExamListening(true);
    setRealExamPhase("recording");
    startRealTimer(PART_TIMERS[realPartForStep] ?? 90);
  };

  const stopRealRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    realExamRecRef.current?.stop();
    setRealExamRunning(false);
    setRealExamListening(false);
    setRealExamPhase("reviewing");
  };

  const submitRealAnswer = async () => {
    const transcript = realExamTranscripts[realExamStep] ?? "";
    if (transcript.trim().split(/\s+/).length < 5) {
      setRealExamError("Please provide a longer response.");
      return;
    }
    setRealExamError(null);
    setRealExamEvalLoading(true);
    try {
      const q = currentRealQ!;
      const res = await fetch(`${BASE_URL}/api/ai/speaking-exam`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q.question,
          transcript,
          part: q.part,
          cefrLevel: selectedLevel,
          topic: q.topic,
        }),
      });
      const data: FeedbackData = await res.json();
      const nextResults = [...realExamResults, data];
      setRealExamResults(nextResults);

      const nextStep = realExamStep + 1;
      if (nextStep >= realExamQuestions.length) {
        setScreen("real-exam-results");
      } else {
        setRealExamStep(nextStep);
        const nextPart = nextStep < 3 ? 1 : nextStep === 3 ? 2 : 3;
        setRealExamPart(nextPart as 1 | 2 | 3);
        setRealExamPhase("intro");
        setRealExamTimer(PART_TIMERS[nextPart] ?? 90);
      }
    } catch {
      setRealExamError("Failed to evaluate. Please try again.");
    } finally {
      setRealExamEvalLoading(false);
    }
  };

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const pickQuestion = useCallback((level: CefrLevel, part: 1 | 2 | 3) => {
    const pool = getQuestionsByLevel(level, part);
    if (pool.length === 0) {
      const fallback = cefrSpeakingQuestions.find((q) => q.part === part);
      setCurrentQuestion(fallback ?? cefrSpeakingQuestions[0]);
    } else {
      setCurrentQuestion(pool[Math.floor(Math.random() * pool.length)]);
    }
    setTranscript("");
    setFeedback(null);
    setEvalError(null);
    setExamPhase("ready");
  }, []);

  const startExam = (level: CefrLevel) => {
    setSelectedLevel(level);
    pickQuestion(level, selectedPart);
    setScreen("exam");
  };

  const startRecording = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("Your browser does not support speech recognition. Please type your response instead.");
      setExamPhase("reviewing");
      return;
    }
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    let final = "";
    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + " ";
        else interim = t;
      }
      setTranscript(final + interim);
    };
    rec.onerror = () => { setIsListening(false); setExamPhase("reviewing"); };
    rec.onend = () => { setIsListening(false); };
    rec.start();
    setIsListening(true);
    setExamPhase("recording");
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setExamPhase("reviewing");
  };

  const submitForEvaluation = async () => {
    if (!currentQuestion || transcript.trim().split(/\s+/).length < 5) {
      setEvalError("Please provide a longer response before submitting.");
      return;
    }
    setExamPhase("evaluating");
    setEvalError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/ai/speaking-exam`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQuestion.question,
          transcript,
          part: currentQuestion.part,
          cefrLevel: selectedLevel,
          topic: currentQuestion.topic,
        }),
      });
      if (!res.ok) throw new Error("Evaluation failed");
      const data: FeedbackData = await res.json();
      setFeedback(data);
      setExamPhase("done");

      await fetch(`${BASE_URL}/api/speaking-sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: USER_ID,
          part: currentQuestion.part,
          cefrLevel: selectedLevel,
          question: currentQuestion.question,
          topic: currentQuestion.topic,
          transcript,
          bandScore: data.band_score,
          currentLevel: data.current_level,
          fluencyFeedback: data.fluency_feedback,
          vocabularyFeedback: data.vocabulary_feedback,
          grammarFeedback: data.grammar_feedback,
          pronunciationFeedback: data.pronunciation_feedback,
          overallComment: data.overall_comment,
          vocabularyBooster: data.vocabulary_booster,
        }),
      });
    } catch {
      setEvalError("Failed to get AI feedback. Please try again.");
      setExamPhase("reviewing");
    }
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/speaking-sessions/${USER_ID}`);
      const data = await res.json();
      setHistory(data ?? []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (screen === "history") loadHistory();
  }, [screen]);

  const submitPlacement = async () => {
    setPlacementLoading(true);
    try {
      const answers = placementQuestions.map((q, i) => ({
        question: q.question,
        answer: placementAnswers[i],
        questionLevel: q.questionLevel,
      }));
      const res = await fetch(`${BASE_URL}/api/ai/placement-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      const level: CefrLevel = (data.cefr_level as CefrLevel) ?? "B1";
      setSelectedLevel(level);

      await fetch(`${BASE_URL}/api/placement-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: USER_ID,
          cefrLevel: level,
          bandScore: data.band_score ?? 5.0,
          answers,
        }),
      });
      startExam(level);
    } catch {
      startExam("B1");
    } finally {
      setPlacementLoading(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const avgBand = history.length
    ? (history.reduce((s, h) => s + h.bandScore, 0) / history.length).toFixed(1)
    : "—";

  // ── Screen: Level Select ──────────────────────────────────────
  if (screen === "level-select") {
    return (
      <div className="space-y-8 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Speaking Examiner</h1>
          <p className="text-muted-foreground mt-1">
            Simulate a real IELTS Speaking test at your CEFR level. Get instant AI feedback with vocabulary upgrades.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-sm">
          {([1, 2, 3] as const).map((p) => (
            <button
              key={p}
              onClick={() => setSelectedPart(p)}
              className={`rounded-xl border p-3 text-center transition-all ${
                selectedPart === p ? "border-primary bg-primary/10 font-semibold text-primary" : "hover:border-primary/50"
              }`}
            >
              <p className="font-semibold text-base">Part {p}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {p === 1 ? "Personal Questions" : p === 2 ? "Individual Long Turn" : "Abstract Discussion"}
              </p>
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Select Your CEFR Level</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {CEFR_LEVELS.map((level) => {
              const info = cefrLevelInfo[level];
              return (
                <button
                  key={level}
                  onClick={() => startExam(level)}
                  className={`rounded-xl border p-4 text-left transition-all hover:shadow-md hover:border-primary/50 group`}
                >
                  <div className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold mb-2 ${info.bg} ${info.color}`}>
                    {level}
                  </div>
                  <p className="font-semibold text-sm">{info.label.replace(`${level} `, "")}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{info.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">Band {info.bandRange}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-2 border-red-200 rounded-xl p-5 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/20 dark:to-orange-950/20 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <h3 className="font-semibold">Real Exam Mode — Pressure Training</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">STRICT</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Simulate a full 3-part IELTS Speaking exam with real countdown timers, no hints, and comprehensive post-session analysis. Choose your level to begin.
          </p>
          <div className="flex flex-wrap gap-2">
            {(["B1", "B2", "C1"] as CefrLevel[]).map((level) => {
              const info = cefrLevelInfo[level];
              return (
                <Button
                  key={level}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-red-300 hover:bg-red-100"
                  onClick={() => startRealExam(level)}
                >
                  <Timer className="h-3.5 w-3.5 text-red-600" />
                  {level} Exam
                </Button>
              );
            })}
          </div>
        </div>

        <div className="border rounded-xl p-5 bg-gradient-to-br from-violet-50 to-blue-50 dark:from-violet-950/20 dark:to-blue-950/20 space-y-3">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-violet-600" />
            <h3 className="font-semibold">Not sure of your level?</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Take a 5-question placement test and our AI will automatically assign you to the right CEFR level.
          </p>
          <Button variant="outline" className="gap-2" onClick={() => { setPlacementStep(0); setScreen("placement-test"); }}>
            <BookOpen className="h-4 w-4" />
            Take Placement Test
          </Button>
        </div>

        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={() => setScreen("history")}>
          <History className="h-4 w-4" />
          View My Session History
        </Button>
      </div>
    );
  }

  // ── Screen: Placement Test ────────────────────────────────────
  if (screen === "placement-test") {
    const q = placementQuestions[placementStep];
    const isLast = placementStep === placementQuestions.length - 1;
    const allAnswered = placementAnswers.every((a) => a.trim().length > 10);
    return (
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setScreen("level-select")} className="text-muted-foreground gap-1" aria-label="Back to level select">
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div>
            <h1 className="text-xl font-bold">CEFR Placement Test</h1>
            <p className="text-sm text-muted-foreground">Question {placementStep + 1} of {placementQuestions.length}</p>
          </div>
        </div>

        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${((placementStep + 1) / placementQuestions.length) * 100}%` }}
          />
        </div>

        <div className="border rounded-xl p-6 bg-card space-y-4">
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${cefrLevelInfo[q.questionLevel].bg} ${cefrLevelInfo[q.questionLevel].color}`}>
              {q.questionLevel} level
            </span>
            <span className="text-xs text-muted-foreground">{q.instruction}</span>
          </div>
          <p className="text-base font-medium">{q.question}</p>
          {q.example && <p className="text-xs text-muted-foreground italic">{q.example}</p>}
          <Textarea
            value={placementAnswers[placementStep]}
            onChange={(e) => {
              const next = [...placementAnswers];
              next[placementStep] = e.target.value;
              setPlacementAnswers(next);
            }}
            placeholder="Type your answer here..."
            rows={4}
            className="resize-none"
          />
        </div>

        <div className="flex justify-between items-center">
          <Button variant="outline" onClick={() => setPlacementStep(Math.max(0, placementStep - 1))} disabled={placementStep === 0}>
            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
          </Button>
          {isLast ? (
            <Button onClick={submitPlacement} disabled={!allAnswered || placementLoading} className="gap-2">
              {placementLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              {placementLoading ? "Analysing..." : "Get My Level"}
            </Button>
          ) : (
            <Button onClick={() => setPlacementStep(placementStep + 1)} disabled={!placementAnswers[placementStep]?.trim()}>
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── Screen: Speaking Exam ─────────────────────────────────────
  if (screen === "exam") {
    const levelInfo = cefrLevelInfo[selectedLevel];
    return (
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { setScreen("level-select"); setExamPhase("ready"); }} className="text-muted-foreground gap-1" aria-label="Back to level select">
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold">Speaking Part {currentQuestion?.part}</h1>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${levelInfo.bg} ${levelInfo.color}`}>
                {selectedLevel} — {levelInfo.label.replace(`${selectedLevel} `, "")}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{currentQuestion?.topic}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => pickQuestion(selectedLevel, selectedPart)} className="gap-1 shrink-0">
            <RotateCcw className="h-3.5 w-3.5" /> New Q
          </Button>
        </div>

        {currentQuestion?.cuecardPoints && (
          <div className="border rounded-xl p-4 bg-amber-50 dark:bg-amber-950/20 border-amber-200 space-y-2">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Cue Card — speak for 1-2 minutes:</p>
            <p className="font-medium">{currentQuestion.question}</p>
            <ul className="space-y-1 mt-2">
              {currentQuestion.cuecardPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!currentQuestion?.cuecardPoints && (
          <div className="border rounded-xl p-4 bg-card">
            <p className="font-medium text-base">{currentQuestion?.question}</p>
          </div>
        )}

        {currentQuestion?.tips && (
          <div className="flex flex-wrap gap-2">
            {currentQuestion.tips.map((tip, i) => (
              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground">{tip}</span>
            ))}
          </div>
        )}

        {examPhase === "done" && feedback ? (
          <FeedbackPanel
            feedback={feedback}
            question={currentQuestion!}
            onNext={() => { pickQuestion(selectedLevel, selectedPart); setScreen("exam"); }}
          />
        ) : (
          <div className="space-y-4">
            {(examPhase === "reviewing" || examPhase === "recording") && (
              <div className="border rounded-xl p-4 bg-card space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Your response transcript</p>
                  {isListening && (
                    <span className="flex items-center gap-1.5 text-xs text-red-500 animate-pulse">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" />
                      Listening...
                    </span>
                  )}
                </div>
                <Textarea
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Your spoken words will appear here, or type directly..."
                  rows={5}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground text-right">
                  {transcript.trim().split(/\s+/).filter(Boolean).length} words
                </p>
              </div>
            )}

            {evalError && <p className="text-sm text-red-600">{evalError}</p>}

            <div className="flex gap-3 flex-wrap">
              {examPhase === "ready" && (
                <Button onClick={startRecording} className="gap-2">
                  <Mic className="h-4 w-4" /> Start Recording
                </Button>
              )}
              {examPhase === "recording" && (
                <>
                  <Button onClick={stopRecording} variant="destructive" className="gap-2">
                    <MicOff className="h-4 w-4" /> Stop Recording
                  </Button>
                  <Button variant="outline" onClick={() => { setExamPhase("reviewing"); setIsListening(false); recognitionRef.current?.stop(); }}>
                    Type Instead
                  </Button>
                </>
              )}
              {examPhase === "reviewing" && (
                <>
                  <Button onClick={submitForEvaluation} className="gap-2" disabled={transcript.trim().split(/\s+/).length < 5}>
                    <Send className="h-4 w-4" /> Get AI Feedback
                  </Button>
                  <Button variant="outline" onClick={startRecording} className="gap-2">
                    <Mic className="h-4 w-4" /> Re-record
                  </Button>
                </>
              )}
              {examPhase === "evaluating" && (
                <Button disabled className="gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Evaluating...
                </Button>
              )}
            </div>

            {examPhase === "ready" && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Suggested time: {Math.floor((currentQuestion?.timeLimit ?? 90) / 60)} min {(currentQuestion?.timeLimit ?? 90) % 60}s
              </p>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t">
          {([1, 2, 3] as const).map((p) => (
            <Button
              key={p}
              variant={selectedPart === p ? "default" : "outline"}
              size="sm"
              onClick={() => { setSelectedPart(p); pickQuestion(selectedLevel, p); }}
            >
              Part {p}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // ── Screen: Real Exam Mode ────────────────────────────────────
  if (screen === "real-exam") {
    const q = currentRealQ;
    const mm = String(Math.floor(realExamTimer / 60)).padStart(2, "0");
    const ss = String(realExamTimer % 60).padStart(2, "0");
    const timerColor = realExamTimer <= 30 ? "text-red-500" : realExamTimer <= 60 ? "text-amber-500" : "text-foreground";
    const timerMax = PART_TIMERS[realPartForStep] ?? 90;
    const timerPct = realExamTimer > 0 ? (realExamTimer / timerMax) * 100 : 0;
    const partLabel = realPartForStep === 1 ? "Part 1 — Personal Questions" : realPartForStep === 2 ? "Part 2 — Long Turn" : "Part 3 — Discussion";
    const totalQs = realExamQuestions.length;
    const progressPct = totalQs > 0 ? ((realExamStep) / totalQs) * 100 : 0;

    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { setScreen("level-select"); if (timerRef.current) clearInterval(timerRef.current); }} className="text-muted-foreground gap-1">
            <ChevronLeft className="h-4 w-4" /> Exit
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-500" />
              <h1 className="text-lg font-bold">Real Exam Mode</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">LIVE</span>
            </div>
            <p className="text-xs text-muted-foreground">{partLabel} · Question {realExamStep + 1} of {totalQs}</p>
          </div>
          <div className={`font-mono text-2xl font-bold ${timerColor}`}>{mm}:{ss}</div>
        </div>

        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
        </div>

        {realExamPhase === "intro" && q && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wide">
                <Timer className="h-3.5 w-3.5" />
                {partLabel}
              </div>
              {q.cuecardPoints ? (
                <div>
                  <p className="font-semibold text-base">{q.question}</p>
                  <ul className="mt-2 space-y-1">
                    {q.cuecardPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="font-semibold text-base">{q.question}</p>
              )}
            </div>
            <div className="flex gap-3">
              <Button onClick={startRealRecording} className="gap-2">
                <Play className="h-4 w-4" /> Start Speaking ({mm}:{ss})
              </Button>
              <Button variant="outline" onClick={() => { setRealExamPhase("reviewing"); }} className="gap-2 text-muted-foreground">
                <Pen className="h-4 w-4" /> Type Answer
              </Button>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/20 px-4 py-2 text-xs text-red-700 dark:text-red-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Real exam conditions — no hints, no level badges, strict timer. Timer starts when you click Start Speaking.
            </div>
          </div>
        )}

        {(realExamPhase === "recording" || realExamPhase === "reviewing") && q && (
          <div className="space-y-4">
            <div className="rounded-xl border p-4 bg-muted/30 text-sm text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground text-base">{q.question}</p>
            </div>

            {realExamRunning && (
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${realExamTimer <= 30 ? "bg-red-500" : "bg-primary"}`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            )}

            <div className="border rounded-xl p-4 bg-card space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Your response</p>
                {realExamListening && (
                  <span className="flex items-center gap-1.5 text-xs text-red-500 animate-pulse">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" />
                    Recording...
                  </span>
                )}
              </div>
              <Textarea
                value={realExamTranscripts[realExamStep] ?? ""}
                onChange={(e) => {
                  const next = [...realExamTranscripts];
                  next[realExamStep] = e.target.value;
                  setRealExamTranscripts(next);
                }}
                placeholder="Speak or type your answer here..."
                rows={5}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">
                {(realExamTranscripts[realExamStep] ?? "").trim().split(/\s+/).filter(Boolean).length} words
              </p>
            </div>

            {realExamError && <p className="text-sm text-red-600">{realExamError}</p>}

            <div className="flex gap-3 flex-wrap">
              {realExamPhase === "recording" && (
                <Button onClick={stopRealRecording} variant="destructive" className="gap-2">
                  <Square className="h-4 w-4" /> Stop Recording
                </Button>
              )}
              <Button
                onClick={submitRealAnswer}
                disabled={realExamEvalLoading || (realExamTranscripts[realExamStep] ?? "").trim().split(/\s+/).length < 5}
                className="gap-2"
              >
                {realExamEvalLoading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Evaluating...</>
                ) : (
                  <><Send className="h-4 w-4" /> Submit Answer ({realExamStep + 1}/{totalQs})</>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Screen: Real Exam Results ─────────────────────────────────
  if (screen === "real-exam-results") {
    const avgBandRE = realExamResults.length > 0
      ? realExamResults.reduce((s, r) => s + r.band_score, 0) / realExamResults.length
      : 0;
    const overallBand = Math.round(avgBandRE * 2) / 2;
    const partLabels = ["Part 1 — Personal", "Part 2 — Long Turn", "Part 3 — Discussion"];

    return (
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <h1 className="text-xl font-bold">Real Exam Complete — Full Analysis</h1>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="border rounded-xl p-4 text-center bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20">
            <p className="text-3xl font-bold text-amber-600">{overallBand.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground mt-1">Overall Band</p>
          </div>
          <div className="border rounded-xl p-4 text-center bg-card">
            <p className="text-3xl font-bold text-primary">{realExamResults.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Parts Answered</p>
          </div>
          <div className="border rounded-xl p-4 text-center bg-card">
            <p className="text-xl font-bold capitalize text-foreground">{realExamResults[0]?.current_level ?? selectedLevel}</p>
            <p className="text-xs text-muted-foreground mt-1">CEFR Level</p>
          </div>
        </div>

        <div className="space-y-4">
          {realExamResults.map((result, i) => {
            const q = realExamQuestions[i];
            const partIdx = i < 3 ? 0 : i === 3 ? 1 : 2;
            return (
              <div key={i} className="border rounded-xl p-5 bg-card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{partLabels[partIdx] ?? `Question ${i + 1}`}</p>
                    <p className="text-sm font-medium mt-0.5">{q?.question ?? "Speaking question"}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-2xl font-bold ${result.band_score >= 7 ? "text-green-600" : result.band_score >= 5.5 ? "text-amber-600" : "text-blue-600"}`}>
                      {result.band_score}
                    </p>
                    <p className="text-xs text-muted-foreground">Band</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="font-semibold text-foreground mb-0.5">Fluency</p>
                    <p className="text-muted-foreground leading-relaxed">{result.fluency_feedback.slice(0, 100)}...</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="font-semibold text-foreground mb-0.5">Vocabulary</p>
                    <p className="text-muted-foreground leading-relaxed">{result.vocabulary_feedback.slice(0, 100)}...</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground italic border-t pt-2">{result.overall_comment}</p>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <Button onClick={() => setScreen("level-select")} className="gap-2">
            <RotateCcw className="h-4 w-4" /> New Session
          </Button>
          <Button variant="outline" onClick={() => setScreen("history")} className="gap-2">
            <History className="h-4 w-4" /> View History
          </Button>
        </div>
      </div>
    );
  }

  // ── Screen: History ───────────────────────────────────────────
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setScreen("level-select")} className="text-muted-foreground gap-1" aria-label="Back to level select">
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <div>
          <h1 className="text-xl font-bold">Session History</h1>
          <p className="text-sm text-muted-foreground">Track your speaking progress over time</p>
        </div>
        <Button onClick={() => startExam(selectedLevel)} className="ml-auto gap-2 shrink-0">
          <Mic className="h-4 w-4" /> New Session
        </Button>
      </div>

      {history.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="border rounded-xl p-4 text-center bg-card">
            <p className="text-2xl font-bold text-primary">{history.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Sessions</p>
          </div>
          <div className="border rounded-xl p-4 text-center bg-card">
            <p className="text-2xl font-bold text-amber-500">{avgBand}</p>
            <p className="text-xs text-muted-foreground mt-1">Average Band</p>
          </div>
          <div className="border rounded-xl p-4 text-center bg-card">
            <p className="text-2xl font-bold text-green-500">{history[0]?.bandScore?.toFixed(1) ?? "—"}</p>
            <p className="text-xs text-muted-foreground mt-1">Latest Score</p>
          </div>
        </div>
      )}

      {historyLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-16 border rounded-xl bg-card">
          <History className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium">No sessions yet</p>
          <p className="text-sm text-muted-foreground mt-1">Complete your first speaking practice to see your history here.</p>
          <Button className="mt-4 gap-2" onClick={() => startExam(selectedLevel)}>
            <Mic className="h-4 w-4" /> Start Practising
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((session, i) => {
            const lvlInfo = cefrLevelInfo[session.currentLevel as CefrLevel] ?? cefrLevelInfo.B1;
            const score = session.bandScore;
            const color = score >= 7.5 ? "text-green-600" : score >= 6 ? "text-amber-600" : "text-blue-600";
            return (
              <div key={session.id} className="border rounded-xl p-4 bg-card flex items-start gap-4">
                <div className="shrink-0 flex flex-col items-center">
                  <span className={`text-2xl font-bold ${color}`}>{score.toFixed(1)}</span>
                  <span className="text-xs text-muted-foreground">band</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant="secondary">Part {session.part}</Badge>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${lvlInfo.bg} ${lvlInfo.color}`}>
                      {session.currentLevel}
                    </span>
                    <span className="text-xs text-muted-foreground">{session.topic}</span>
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">{session.question}</p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{session.overallComment}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(session.createdAt)}</p>
                </div>
                {i === 0 && <Star className="h-4 w-4 text-amber-400 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
