import { useState, useRef } from "react";
import {
  Pen, Send, RotateCcw, CheckCircle, AlertCircle, TrendingUp,
  Sparkles, Loader2, ChevronLeft, BookOpen, Target, Lightbulb,
  ArrowUpRight, ListChecks, Repeat2, FileText, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const TASK1_PROMPTS = [
  {
    label: "Bar Chart — Education",
    prompt: "The bar chart below shows the percentage of students who passed their final exams in five different schools in 2023. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
  },
  {
    label: "Line Graph — Internet Usage",
    prompt: "The line graph below shows the percentage of households in three countries that had internet access between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
  },
  {
    label: "Process Diagram — Water Cycle",
    prompt: "The diagram below illustrates the water cycle. Summarise the information by selecting and reporting the main features.",
  },
];

const TASK2_PROMPTS = [
  {
    label: "Opinion — Technology",
    prompt: "Some people believe that technology has made our lives more complicated, while others think it has made life simpler. Discuss both views and give your own opinion.",
  },
  {
    label: "Problem & Solution — Environment",
    prompt: "Climate change is one of the biggest threats facing the world today. What are the main causes of climate change, and what measures can be taken to tackle this problem?",
  },
  {
    label: "Agree/Disagree — Education",
    prompt: "Some people believe that university education should be free for all students, while others think students should pay tuition fees. Do you agree or disagree? Give reasons for your answer.",
  },
];

interface GrammarError {
  original: string;
  correction: string;
  explanation: string;
}

interface WeakStructure {
  original: string;
  improved: string;
  explanation: string;
}

interface Repetition {
  word: string;
  count: number;
  alternatives: string[];
}

interface WritingAnalysis {
  band_score: number;
  task_achievement: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammatical_range: number;
  word_count: number;
  strengths: string[];
  grammar_errors: GrammarError[];
  weak_structures: WeakStructure[];
  repetition: Repetition[];
  improvement_suggestions: string[];
  model_sentence: string;
}

function BandRing({ score, size = 110 }: { score: number; size?: number }) {
  const r = size * 0.4;
  const circ = 2 * Math.PI * r;
  const dash = circ * (score / 9);
  const color =
    score >= 7.5 ? "#22c55e" : score >= 6.0 ? "#f59e0b" : score >= 4.5 ? "#3b82f6" : "#ef4444";
  const cx = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="#e5e7eb" strokeWidth={size * 0.08} />
      <circle
        cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={size * 0.08}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circ}`}
        strokeDashoffset={circ * 0.25}
        style={{ transition: "stroke-dasharray 1s ease" }}
      />
      <text x={cx} y={cx - 6} textAnchor="middle" fontSize={size * 0.22} fontWeight="bold" fill={color}>{score}</text>
      <text x={cx} y={cx + size * 0.1} textAnchor="middle" fontSize={size * 0.09} fill="#6b7280">Band</text>
    </svg>
  );
}

function CriterionBar({ label, score }: { label: string; score: number }) {
  const pct = (score / 9) * 100;
  const color = score >= 7 ? "bg-green-500" : score >= 5.5 ? "bg-amber-500" : "bg-blue-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-bold text-foreground">{score.toFixed(1)}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-1000`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function WritingPracticePage() {
  const [taskType, setTaskType] = useState<"task1" | "task2">("task2");
  const [selectedPromptIndex, setSelectedPromptIndex] = useState(0);
  const [customPrompt, setCustomPrompt] = useState("");
  const [useCustomPrompt, setUseCustomPrompt] = useState(false);
  const [essay, setEssay] = useState("");
  const [analysis, setAnalysis] = useState<WritingAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const prompts = taskType === "task1" ? TASK1_PROMPTS : TASK2_PROMPTS;
  const activePrompt = useCustomPrompt ? customPrompt : prompts[selectedPromptIndex]?.prompt ?? "";
  const wordCount = essay.trim().split(/\s+/).filter(Boolean).length;
  const minWords = taskType === "task1" ? 150 : 250;
  const wordCountOk = wordCount >= minWords;

  const analyze = async () => {
    if (!essay.trim() || wordCount < 50) {
      setError("Please write at least 50 words before analyzing.");
      return;
    }
    setError(null);
    setLoading(true);
    setAnalysis(null);
    try {
      const res = await fetch(`${BASE_URL}/api/ai/writing-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskType, prompt: activePrompt, essay }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      const data: WritingAnalysis = await res.json();
      setAnalysis(data);
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    } catch {
      setError("Could not get AI feedback. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setEssay("");
    setAnalysis(null);
    setError(null);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Pen className="h-6 w-6 text-emerald-600" />
          Writing AI Correction
        </h1>
        <p className="text-muted-foreground mt-1">
          Get detailed AI feedback with grammar corrections, structure analysis, and a Band Score estimate.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => { setTaskType("task1"); setSelectedPromptIndex(0); setAnalysis(null); }}
          className={`rounded-xl border p-4 text-left transition-all ${taskType === "task1" ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" : "hover:border-muted-foreground/30"}`}
        >
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-sm">Task 1</span>
            <Badge variant="secondary" className="text-xs">150+ words</Badge>
          </div>
          <p className="text-xs text-muted-foreground">Describe a graph, chart, table or process diagram</p>
        </button>
        <button
          onClick={() => { setTaskType("task2"); setSelectedPromptIndex(0); setAnalysis(null); }}
          className={`rounded-xl border p-4 text-left transition-all ${taskType === "task2" ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" : "hover:border-muted-foreground/30"}`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Pen className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-sm">Task 2</span>
            <Badge variant="secondary" className="text-xs">250+ words</Badge>
          </div>
          <p className="text-xs text-muted-foreground">Write an essay on a given topic or argument</p>
        </button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            Task Prompt
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {prompts.map((p, i) => (
              <button
                key={i}
                onClick={() => { setSelectedPromptIndex(i); setUseCustomPrompt(false); }}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                  !useCustomPrompt && selectedPromptIndex === i
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-muted hover:border-primary/50 text-muted-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => setUseCustomPrompt(true)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                useCustomPrompt
                  ? "border-primary bg-primary/10 text-primary font-medium"
                  : "border-muted hover:border-primary/50 text-muted-foreground"
              }`}
            >
              Custom Prompt
            </button>
          </div>

          {useCustomPrompt ? (
            <Textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Paste your own IELTS writing prompt here..."
              rows={3}
              className="resize-none text-sm"
            />
          ) : (
            <div className="rounded-lg bg-muted/50 p-3 text-sm text-foreground leading-relaxed">
              {activePrompt}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Pen className="h-4 w-4 text-primary" />
              Your Essay
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${wordCountOk ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                {wordCount} / {minWords}+ words
              </span>
              {!wordCountOk && wordCount > 0 && (
                <span className="text-xs text-amber-600">{minWords - wordCount} more needed</span>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            ref={textareaRef}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder={`Write your ${taskType === "task1" ? "Task 1 response" : "Task 2 essay"} here...`}
            rows={14}
            className="resize-none font-serif text-base leading-relaxed"
          />
          <div className="flex items-center justify-between">
            <Progress value={Math.min(100, (wordCount / minWords) * 100)} className="h-1.5 w-32" />
            {error && <p className="text-sm text-destructive flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" /> {error}</p>}
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={reset} disabled={loading}>
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear
              </Button>
              <Button onClick={analyze} disabled={loading || wordCount < 50} className="gap-2">
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing...</>
                ) : (
                  <><Send className="h-4 w-4" /> Analyze Essay</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {analysis && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <h2 className="text-lg font-bold">AI Writing Analysis</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/20 dark:to-green-950/20">
              <CardContent className="pt-5 flex flex-col items-center gap-3">
                <BandRing score={analysis.band_score} />
                <div className="w-full space-y-2 pt-2 border-t">
                  <CriterionBar label="Task Achievement" score={analysis.task_achievement} />
                  <CriterionBar label="Coherence & Cohesion" score={analysis.coherence_cohesion} />
                  <CriterionBar label="Lexical Resource" score={analysis.lexical_resource} />
                  <CriterionBar label="Grammar Range" score={analysis.grammatical_range} />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              {analysis.strengths?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Star className="h-4 w-4 text-amber-500" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {analysis.strengths.map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />
                        {s}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {analysis.improvement_suggestions?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-blue-500" />
                      Key Improvements
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {analysis.improvement_suggestions.map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <ArrowUpRight className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                        {s}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {analysis.grammar_errors?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  Grammar Corrections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysis.grammar_errors.map((err, i) => (
                  <div key={i} className="rounded-lg border bg-red-50/40 dark:bg-red-950/10 p-4 space-y-2">
                    <div className="flex flex-wrap gap-3 items-start">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">Error</p>
                        <p className="text-sm line-through text-muted-foreground italic">"{err.original}"</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-1">Correction</p>
                        <p className="text-sm font-medium text-foreground">"{err.correction}"</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground border-t pt-2">{err.explanation}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {analysis.weak_structures?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-500" />
                  Weak Structures — Upgrade Your Writing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysis.weak_structures.map((ws, i) => (
                  <div key={i} className="rounded-lg border bg-amber-50/40 dark:bg-amber-950/10 p-4 space-y-2">
                    <div className="flex flex-wrap gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-1">Basic</p>
                        <p className="text-sm text-muted-foreground italic">"{ws.original}"</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Upgraded</p>
                        <p className="text-sm font-medium text-foreground">"{ws.improved}"</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground border-t pt-2">{ws.explanation}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {analysis.repetition?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Repeat2 className="h-4 w-4 text-purple-500" />
                  Repetition Issues
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analysis.repetition.map((rep, i) => (
                  <div key={i} className="flex items-center gap-4 rounded-lg border p-3 bg-purple-50/30 dark:bg-purple-950/10">
                    <div className="shrink-0 text-center">
                      <p className="text-lg font-bold text-purple-600">×{rep.count}</p>
                      <p className="text-xs font-semibold text-foreground">"{rep.word}"</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1.5">Try instead:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {rep.alternatives.map((alt, j) => (
                          <span key={j} className="text-xs px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 font-medium">
                            {alt}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {analysis.model_sentence && (
            <Card className="border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Model Sentence — Band 8+ Style
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground italic leading-relaxed">"{analysis.model_sentence}"</p>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-3">
            <Button onClick={reset} variant="outline" className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Write Another Essay
            </Button>
            <Button onClick={analyze} className="gap-2" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Re-analyze
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
