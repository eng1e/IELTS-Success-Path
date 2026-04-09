import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  useGetWeeklySchedule,
  getGetWeeklyScheduleQueryKey,
  getListTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  BookOpen,
  Pen,
  Headphones,
  Mic,
  Clock,
  CheckCircle,
  XCircle,
  Target,
  Radio,
  StopCircle,
  Loader2,
  Star,
  AlertCircle,
  Rocket,
  ChevronDown,
  ChevronUp,
  BookMarked,
  Volume2,
} from "lucide-react";

const skillIcons: Record<string, typeof BookOpen> = {
  reading: BookOpen,
  writing: Pen,
  listening: Headphones,
  speaking: Mic,
};

const skillBadgeColors: Record<string, string> = {
  reading: "bg-blue-100 text-blue-700",
  writing: "bg-emerald-100 text-emerald-700",
  listening: "bg-purple-100 text-purple-700",
  speaking: "bg-amber-100 text-amber-700",
};

const statusIcons: Record<string, typeof CheckCircle> = {
  completed: CheckCircle,
  skipped: XCircle,
  pending: Clock,
};

const DAY_TYPE_CONFIG = {
  reading_writing: {
    label: "Reading & Writing",
    shortLabel: "R+W",
    icons: [BookOpen, Pen],
    colors: ["text-blue-600", "text-emerald-600"],
    headerBg: "from-blue-50 to-emerald-50 border-blue-200",
    cellBg: "bg-blue-50 border-blue-200 text-blue-900",
    badge: "bg-blue-100 text-blue-800",
    dot: "bg-blue-500",
  },
  listening_speaking: {
    label: "Listening & Speaking",
    shortLabel: "L+S",
    icons: [Headphones, Mic],
    colors: ["text-purple-600", "text-amber-600"],
    headerBg: "from-purple-50 to-amber-50 border-purple-200",
    cellBg: "bg-purple-50 border-purple-200 text-purple-900",
    badge: "bg-purple-100 text-purple-800",
    dot: "bg-purple-500",
  },
  review: {
    label: "Weekly Review",
    shortLabel: "Rev",
    icons: [Star, BookOpen],
    colors: ["text-orange-500", "text-gray-600"],
    headerBg: "from-orange-50 to-gray-50 border-orange-200",
    cellBg: "bg-orange-50 border-orange-200 text-orange-900",
    badge: "bg-orange-100 text-orange-800",
    dot: "bg-orange-500",
  },
  exam: {
    label: "Exam Day!",
    shortLabel: "EXAM",
    icons: [Target, Star],
    colors: ["text-red-600", "text-red-600"],
    headerBg: "from-red-50 to-red-50 border-red-300",
    cellBg: "bg-red-100 border-red-400 text-red-900",
    badge: "bg-red-100 text-red-800",
    dot: "bg-red-500",
  },
};

const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const CEFR_COLORS: Record<string, string> = {
  A1: "text-red-600 bg-red-50 border-red-200",
  A2: "text-orange-600 bg-orange-50 border-orange-200",
  B1: "text-yellow-600 bg-yellow-50 border-yellow-200",
  B2: "text-blue-600 bg-blue-50 border-blue-200",
  C1: "text-emerald-600 bg-emerald-50 border-emerald-200",
  C2: "text-purple-600 bg-purple-50 border-purple-200",
};

interface Goal {
  id: number;
  examDate: string;
  targetBandScore: number;
  currentCefrLevel: string;
  weeklyStudyHours: number;
  daysRemaining: number;
}

interface CalendarDay {
  date: string;
  dayName: string;
  shortName: string;
  dayOfWeek: number;
  dayType: string;
  isToday: boolean;
  isExamDay: boolean;
  taskCount: number;
  completedCount: number;
  totalMinutes: number;
  progress: number;
}

interface CalendarData {
  days: CalendarDay[];
  examDate: string | null;
  daysUntilExam: number | null;
  nextDayType: string;
  currentGoal: { targetBandScore: number; currentCefrLevel: string; examDate: string } | null;
}

interface SpeakingAssessment {
  cefr_level: string;
  band_score: number;
  explanation: string;
}

function SpeakingTaskCard({ question, timerSeconds, status }: { question: string; timerSeconds: number; status: string }) {
  const [phase, setPhase] = useState<"idle" | "countdown" | "recording" | "processing" | "done">(
    status === "completed" ? "done" : "idle"
  );
  const [timeLeft, setTimeLeft] = useState(timerSeconds);
  const [transcript, setTranscript] = useState("");
  const [assessment, setAssessment] = useState<SpeakingAssessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdownLeft, setCountdownLeft] = useState(3);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRecording = useCallback(async (finalTranscript: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) recognitionRef.current.stop();
    setPhase("processing");
    const text = finalTranscript.trim();
    if (!text) {
      setError("No speech detected. Please try again.");
      setPhase("idle");
      setTimeLeft(timerSeconds);
      return;
    }
    try {
      const resp = await fetch("/api/ai/speaking-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, transcript: text, part: "2", cefrLevel: "B2", topic: "general" }),
      });
      if (!resp.ok) throw new Error();
      setAssessment(await resp.json());
      setPhase("done");
    } catch {
      setError("Assessment failed. Please try again.");
      setPhase("idle");
      setTimeLeft(timerSeconds);
    }
  }, [question, timerSeconds]);

  const beginRecording = useCallback(() => {
    const SR = window.SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition;
    if (!SR) { setError("Speech recognition not supported in this browser. Use Chrome or Edge."); return; }
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;
    let acc = "";
    recognition.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) acc += e.results[i][0].transcript + " ";
        else interim = e.results[i][0].transcript;
      }
      setTranscript(acc + interim);
    };
    recognition.onerror = () => { setError("Microphone error. Check permissions."); setPhase("idle"); setTimeLeft(timerSeconds); };
    recognition.start();
    setPhase("recording");
    let left = timerSeconds;
    setTimeLeft(left);
    timerRef.current = setInterval(() => {
      left--;
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(timerRef.current!);
        recognition.stop();
        recognition.onend = () => stopRecording(acc);
      }
    }, 1000);
  }, [timerSeconds, stopRecording]);

  const startCountdown = useCallback(() => {
    setError(null); setTranscript(""); setAssessment(null);
    let c = 3; setCountdownLeft(c); setPhase("countdown");
    const iv = setInterval(() => { c--; setCountdownLeft(c); if (c <= 0) { clearInterval(iv); beginRecording(); } }, 1000);
  }, [beginRecording]);

  const handleStop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) {
      const saved = transcript;
      recognitionRef.current.onend = () => stopRecording(saved);
      recognitionRef.current.stop();
    }
  }, [transcript, stopRecording]);

  const reset = useCallback(() => { setPhase("idle"); setTimeLeft(timerSeconds); setTranscript(""); setAssessment(null); setError(null); }, [timerSeconds]);

  const pct = ((timerSeconds - timeLeft) / timerSeconds) * 100;
  const cefrColor = assessment ? (CEFR_COLORS[assessment.cefr_level] ?? "text-gray-600 bg-gray-50 border-gray-200") : "";

  return (
    <div className="mt-2 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <Mic className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
        <p className="text-sm font-medium text-amber-900 leading-snug">{question}</p>
      </div>
      {error && (
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />{error}
        </div>
      )}
      {phase === "idle" && (
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={startCountdown} className="bg-amber-600 hover:bg-amber-700 text-white gap-2">
            <Radio className="h-4 w-4" />Start ({timerSeconds}s)
          </Button>
          <span className="text-xs text-muted-foreground">AI rates your fluency, vocabulary & CEFR level</span>
        </div>
      )}
      {phase === "countdown" && (
        <div className="flex items-center justify-center py-2">
          <div className="text-center">
            <div className="text-4xl font-bold text-amber-600">{countdownLeft}</div>
            <p className="text-xs text-muted-foreground mt-1">Get ready…</p>
          </div>
        </div>
      )}
      {phase === "recording" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-red-600 font-medium">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Recording — {timeLeft}s left
            </div>
            <Button size="sm" variant="outline" onClick={handleStop} className="gap-1 text-xs h-7">
              <StopCircle className="h-3 w-3" />Stop
            </Button>
          </div>
          <Progress value={pct} className="h-1 bg-red-100 [&>div]:bg-red-500" />
          {transcript && <p className="text-xs text-muted-foreground italic bg-white rounded p-2 border">{transcript}</p>}
        </div>
      )}
      {phase === "processing" && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />Analysing with AI…
        </div>
      )}
      {phase === "done" && assessment && (
        <div className="space-y-2">
          <div className={`rounded-lg border px-4 py-3 ${cefrColor}`}>
            <div className="flex items-center justify-between">
              <div><p className="text-xs font-medium uppercase tracking-wide opacity-60">CEFR</p><p className="text-2xl font-bold">{assessment.cefr_level}</p></div>
              <div className="text-right"><p className="text-xs font-medium uppercase tracking-wide opacity-60">Band</p><p className="text-2xl font-bold">{assessment.band_score}</p></div>
            </div>
            <p className="text-sm mt-2 opacity-80">{assessment.explanation}</p>
          </div>
          <Button size="sm" variant="outline" onClick={reset} className="text-xs h-7">Try Again</Button>
        </div>
      )}
    </div>
  );
}

function ExamCountdown({ daysRemaining, examDate }: { daysRemaining: number; examDate: string }) {
  const urgency = daysRemaining <= 14 ? "red" : daysRemaining <= 30 ? "amber" : "blue";
  const colors = {
    red: "from-red-600 to-red-700 border-red-500",
    amber: "from-amber-500 to-orange-600 border-amber-400",
    blue: "from-blue-600 to-indigo-700 border-blue-500",
  };
  return (
    <div className={`rounded-2xl bg-gradient-to-r ${colors[urgency]} border text-white p-5 flex items-center justify-between`}>
      <div>
        <p className="text-sm opacity-80 font-medium">Exam Countdown</p>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-4xl font-bold">{daysRemaining}</span>
          <span className="text-lg opacity-80">days remaining</span>
        </div>
        <p className="text-xs opacity-70 mt-1">Exam: {new Date(examDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
      </div>
      <div className="text-right">
        <div className="text-5xl">🎯</div>
        {daysRemaining <= 7 && <p className="text-xs opacity-80 mt-1 font-medium">Final week!</p>}
        {daysRemaining <= 30 && daysRemaining > 7 && <p className="text-xs opacity-80 mt-1">Intensive phase</p>}
        {daysRemaining > 30 && <p className="text-xs opacity-80 mt-1">Building momentum</p>}
      </div>
    </div>
  );
}

function CalendarGrid({ calendar }: { calendar: CalendarData }) {
  const week1 = calendar.days.slice(0, 7);
  const week2 = calendar.days.slice(7, 14);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">14-Day Study Calendar</h2>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" />R+W</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-500" />L+S</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" />Review</span>
          {calendar.examDate && <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" />Exam</span>}
        </div>
      </div>

      {[week1, week2].map((week, wi) => (
        <div key={wi} className="grid grid-cols-7 gap-1.5">
          {week.map((day) => {
            const cfg = DAY_TYPE_CONFIG[day.dayType as keyof typeof DAY_TYPE_CONFIG] ?? DAY_TYPE_CONFIG.reading_writing;
            return (
              <div
                key={day.date}
                className={`rounded-xl border-2 p-2 text-center transition-all ${cfg.cellBg} ${
                  day.isToday ? "ring-2 ring-offset-1 ring-primary shadow-md scale-105" : ""
                } ${day.isExamDay ? "border-red-500 ring-2 ring-red-400" : ""}`}
              >
                <p className="text-xs font-medium opacity-70">{day.shortName}</p>
                <p className={`text-base font-bold ${day.isToday ? "text-primary" : ""}`}>
                  {parseInt(day.date.split("-")[2])}
                </p>
                <div className="mt-1">
                  <span className={`inline-block text-xs font-bold px-1.5 py-0.5 rounded-full ${cfg.badge}`}>
                    {day.isExamDay ? "🎯" : cfg.shortLabel}
                  </span>
                </div>
                {day.taskCount > 0 && (
                  <div className="mt-1.5">
                    <div className="w-full bg-white/60 rounded-full h-1">
                      <div
                        className={`h-1 rounded-full ${cfg.dot}`}
                        style={{ width: `${day.progress}%` }}
                      />
                    </div>
                    <p className="text-xs opacity-60 mt-0.5">{day.taskCount} tasks</p>
                  </div>
                )}
                {day.taskCount === 0 && !day.isExamDay && (
                  <p className="text-xs opacity-40 mt-1">—</p>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {calendar.nextDayType && (
        <div className={`rounded-xl border p-3 bg-gradient-to-r ${DAY_TYPE_CONFIG[calendar.nextDayType as keyof typeof DAY_TYPE_CONFIG]?.headerBg ?? "from-gray-50 to-gray-50 border-gray-200"}`}>
          <div className="flex items-center gap-2">
            {(DAY_TYPE_CONFIG[calendar.nextDayType as keyof typeof DAY_TYPE_CONFIG]?.icons ?? [BookOpen, Pen]).map((Icon, i) => (
              <Icon key={i} className={`h-4 w-4 ${(DAY_TYPE_CONFIG[calendar.nextDayType as keyof typeof DAY_TYPE_CONFIG]?.colors ?? ["text-gray-500", "text-gray-500"])[i]}`} />
            ))}
            <span className="text-sm font-semibold">
              Tomorrow: {DAY_TYPE_CONFIG[calendar.nextDayType as keyof typeof DAY_TYPE_CONFIG]?.label ?? "Study Day"}
            </span>
          </div>
          {calendar.nextDayType === "reading_writing" && (
            <p className="text-xs text-muted-foreground mt-1">Prepare academic vocabulary and essay structure techniques</p>
          )}
          {calendar.nextDayType === "listening_speaking" && (
            <p className="text-xs text-muted-foreground mt-1">Practice active listening and record timed spoken responses for AI feedback</p>
          )}
          {calendar.nextDayType === "review" && (
            <p className="text-xs text-muted-foreground mt-1">Consolidate this week's learning across all four skills</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudyPlanPage() {
  const queryClient = useQueryClient();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklySchedule();
  const [expandedTasks, setExpandedTasks] = useState<Set<number>>(new Set());
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [showWeekly, setShowWeekly] = useState(true);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [calendar, setCalendar] = useState<CalendarData | null>(null);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [goalLoading, setGoalLoading] = useState(true);
  const [goalSubmitting, setGoalSubmitting] = useState(false);

  const [examDate, setExamDate] = useState("");
  const [targetScore, setTargetScore] = useState("6.5");
  const [cefrLevel, setCefrLevel] = useState("B1");
  const [weeklyHours, setWeeklyHours] = useState("10");

  const fetchGoal = async () => {
    try {
      const r = await fetch("/api/goals");
      if (r.ok) setGoal(await r.json());
    } catch { /* no goal yet */ }
    setGoalLoading(false);
  };

  const fetchCalendar = async () => {
    try {
      const r = await fetch("/api/study-plan/calendar");
      if (r.ok) setCalendar(await r.json());
    } catch { /* no calendar */ }
    setCalendarLoading(false);
  };

  useEffect(() => { fetchGoal(); fetchCalendar(); }, []);

  const handleGoalSubmit = async () => {
    if (!examDate) return;
    setGoalSubmitting(true);
    try {
      const r = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examDate,
          targetBandScore: parseFloat(targetScore),
          currentCefrLevel: cefrLevel,
          weeklyStudyHours: parseFloat(weeklyHours),
        }),
      });
      if (r.ok) {
        setShowGoalForm(false);
        await fetchGoal();
        await fetchCalendar();
        queryClient.invalidateQueries({ queryKey: getGetWeeklyScheduleQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      }
    } finally {
      setGoalSubmitting(false);
    }
  };

  const toggleTask = (id: number) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const today = new Date().toISOString().split("T")[0];
  const hasGoal = !!goal;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-study-plan-title">Study Plan</h1>
          <p className="text-muted-foreground text-sm">Smart goal-driven scheduling with paired skills</p>
        </div>
        <Button onClick={() => setShowGoalForm(!showGoalForm)} className="gap-2" data-testid="button-new-plan">
          <Rocket className="h-4 w-4" />
          {hasGoal ? "Update Goal" : "Set My Goal"}
        </Button>
      </div>

      {showGoalForm && (
        <Card className="border-2 border-primary/20 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Smart Goal Setup — Generates your personalised study plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="font-medium">📅 Exam Date <span className="text-red-500">*</span></Label>
                <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="mt-1" data-testid="input-plan-date" />
              </div>
              <div>
                <Label className="font-medium">🎯 Target Band Score</Label>
                <Select value={targetScore} onValueChange={setTargetScore}>
                  <SelectTrigger className="mt-1" data-testid="select-plan-target"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-medium">📊 Current CEFR Level</Label>
                <Select value={cefrLevel} onValueChange={setCefrLevel}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CEFR_LEVELS.map((l) => (
                      <SelectItem key={l} value={l}>{l} — {l === "A1" ? "Beginner" : l === "A2" ? "Elementary" : l === "B1" ? "Intermediate" : l === "B2" ? "Upper-Intermediate" : l === "C1" ? "Advanced" : "Mastery"}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-medium">⏱ Weekly Study Hours</Label>
                <Select value={weeklyHours} onValueChange={setWeeklyHours}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["5", "7", "10", "14", "20", "28"].map((h) => (
                      <SelectItem key={h} value={h}>{h}h/week</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-xl bg-muted/40 p-4 space-y-2 text-sm">
              <p className="font-semibold text-foreground">How the smart plan works:</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-muted-foreground">
                <div className="flex items-start gap-2">
                  <BookMarked className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                  <span><strong className="text-blue-600">Sun · Tue · Thu:</strong> Reading & Writing — vocabulary, essays, timed reading</span>
                </div>
                <div className="flex items-start gap-2">
                  <Volume2 className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" />
                  <span><strong className="text-purple-600">Mon · Wed · Fri:</strong> Listening & Speaking — audio practice + AI speaking exam</span>
                </div>
                <div className="flex items-start gap-2">
                  <Star className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
                  <span><strong className="text-orange-600">Saturday:</strong> Weekly review — consolidate all 4 skills</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Difficulty increases gradually in 3 phases as your exam approaches.</p>
            </div>

            <Button onClick={handleGoalSubmit} disabled={goalSubmitting || !examDate} className="gap-2" data-testid="button-generate-plan">
              {goalSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Generating plan…</> : <><Rocket className="h-4 w-4" />Generate Smart Plan</>}
            </Button>
          </CardContent>
        </Card>
      )}

      {goal && (
        <ExamCountdown daysRemaining={goal.daysRemaining} examDate={goal.examDate} />
      )}

      {goal && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-gradient-to-br from-blue-50 to-emerald-50 border-blue-100">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <BookOpen className="h-4 w-4 text-blue-500" />
                <Pen className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-xs font-bold text-blue-800">Reading & Writing</p>
              <p className="text-xs text-muted-foreground">Sun · Tue · Thu</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-50 to-amber-50 border-purple-100">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Headphones className="h-4 w-4 text-purple-500" />
                <Mic className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-xs font-bold text-purple-800">Listening & Speaking</p>
              <p className="text-xs text-muted-foreground">Mon · Wed · Fri</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-100">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-4 w-4 text-orange-500" />
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CEFR_COLORS[goal.currentCefrLevel] ?? "bg-gray-100"}`}>
                  {goal.currentCefrLevel}
                </span>
              </div>
              <p className="text-xs font-bold text-orange-800">Weekly Review</p>
              <p className="text-xs text-muted-foreground">Saturday · Current: {goal.currentCefrLevel}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {!goal && !goalLoading && (
        <Card className="border-dashed border-2 border-primary/20">
          <CardContent className="p-8 text-center">
            <Rocket className="h-12 w-12 text-primary/40 mx-auto mb-3" />
            <p className="text-lg font-semibold mb-1">Set your IELTS goal to begin</p>
            <p className="text-sm text-muted-foreground mb-4">Tell us your exam date, target score, and current level — we'll build a smart plan that gets more intensive as the exam approaches.</p>
            <Button onClick={() => setShowGoalForm(true)} className="gap-2">
              <Rocket className="h-4 w-4" />Set My Goal
            </Button>
          </CardContent>
        </Card>
      )}

      {calendarLoading ? (
        <Skeleton className="h-48" />
      ) : calendar ? (
        <CalendarGrid calendar={calendar} />
      ) : null}

      <div>
        <button
          className="flex items-center gap-2 text-sm font-semibold hover:text-primary transition-colors"
          onClick={() => setShowWeekly(!showWeekly)}
        >
          {showWeekly ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          This Week's Detailed Schedule
        </button>
      </div>

      {showWeekly && (
        weeklyLoading ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : weekly && weekly.length > 0 ? (
          <div className="space-y-2">
            {weekly.map((day) => {
              const isToday = day.tasks.length > 0 && day.tasks[0].scheduledDate?.toString().slice(0, 10) === today;
              const dayTypePrimary = day.tasks.length > 0 ? (day.tasks[0].dayType ?? "reading_writing") : "reading_writing";
              const dtConfig = DAY_TYPE_CONFIG[dayTypePrimary as keyof typeof DAY_TYPE_CONFIG] ?? DAY_TYPE_CONFIG.reading_writing;
              const [Icon1, Icon2] = dtConfig.icons;

              return (
                <Card key={day.dayOfWeek} className={`overflow-hidden ${isToday ? "ring-2 ring-primary/40 shadow-md" : ""}`}>
                  <div className={`px-4 py-2.5 border-b flex items-center justify-between bg-gradient-to-r ${dtConfig.headerBg}`}>
                    <div className="flex items-center gap-2">
                      <Icon1 className={`h-4 w-4 ${dtConfig.colors[0]}`} />
                      <Icon2 className={`h-4 w-4 ${dtConfig.colors[1]}`} />
                      <span className="font-semibold text-sm">{day.dayName}</span>
                      {isToday && <Badge className="text-xs bg-primary text-primary-foreground">Today</Badge>}
                      {day.tasks.length > 0 && (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${dtConfig.badge}`}>
                          {dtConfig.label}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">{day.totalMinutes} min</span>
                  </div>
                  <CardContent className="p-3">
                    {day.tasks.length > 0 ? (
                      <div className="space-y-1.5">
                        {day.tasks.map((task) => {
                          const Icon = skillIcons[task.skill] ?? BookOpen;
                          const StatusIcon = statusIcons[task.status] ?? Clock;
                          const isSpeaking = task.skill === "speaking" && task.speakingQuestion;
                          const isExpanded = expandedTasks.has(task.id);

                          return (
                            <div key={task.id} data-testid={`task-${task.id}`}>
                              <div
                                className={`flex items-center gap-3 text-sm p-2.5 rounded-lg transition-colors ${
                                  isSpeaking
                                    ? "bg-amber-50 border border-amber-100 cursor-pointer hover:bg-amber-100/60"
                                    : "bg-muted/30 hover:bg-muted/50"
                                }`}
                                onClick={() => isSpeaking && toggleTask(task.id)}
                              >
                                <Badge className={`${skillBadgeColors[task.skill] ?? ""} text-xs shrink-0`} variant="secondary">
                                  <Icon className="h-3 w-3 mr-1" />{task.skill}
                                </Badge>
                                <span className="flex-1 text-sm font-medium leading-tight">{task.title}</span>
                                <span className="text-muted-foreground text-xs shrink-0">{task.durationMinutes}m</span>
                                {isSpeaking && (
                                  <span className="text-xs text-amber-600 shrink-0">{task.speakingTimerSeconds}s ▸</span>
                                )}
                                <StatusIcon className={`h-4 w-4 shrink-0 ${
                                  task.status === "completed" ? "text-emerald-500" :
                                  task.status === "skipped" ? "text-muted-foreground" :
                                  "text-amber-500"
                                }`} />
                              </div>
                              {isSpeaking && isExpanded && (
                                <SpeakingTaskCard
                                  question={task.speakingQuestion!}
                                  timerSeconds={task.speakingTimerSeconds ?? 90}
                                  status={task.status}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground py-1">No tasks scheduled</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null
      )}
    </div>
  );
}
