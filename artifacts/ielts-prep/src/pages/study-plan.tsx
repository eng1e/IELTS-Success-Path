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
  useGetStudyPlan,
  useGetWeeklySchedule,
  useGenerateStudyPlan,
  getGetStudyPlanQueryKey,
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
  Plus,
  Target,
  Radio,
  StopCircle,
  Loader2,
  Star,
  AlertCircle,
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
    label: "Reading & Writing Day",
    icons: [BookOpen, Pen],
    colors: ["text-blue-600", "text-emerald-600"],
    bg: "bg-gradient-to-r from-blue-50 to-emerald-50 border-blue-200",
    badge: "bg-blue-100 text-blue-800",
  },
  listening_speaking: {
    label: "Listening & Speaking Day",
    icons: [Headphones, Mic],
    colors: ["text-purple-600", "text-amber-600"],
    bg: "bg-gradient-to-r from-purple-50 to-amber-50 border-purple-200",
    badge: "bg-purple-100 text-purple-800",
  },
  review: {
    label: "Weekly Review Day",
    icons: [Star, BookOpen],
    colors: ["text-orange-500", "text-gray-600"],
    bg: "bg-gradient-to-r from-orange-50 to-gray-50 border-orange-200",
    badge: "bg-orange-100 text-orange-800",
  },
};

const CEFR_COLORS: Record<string, string> = {
  A1: "text-red-600 bg-red-50 border-red-200",
  A2: "text-orange-600 bg-orange-50 border-orange-200",
  B1: "text-yellow-600 bg-yellow-50 border-yellow-200",
  B2: "text-blue-600 bg-blue-50 border-blue-200",
  C1: "text-emerald-600 bg-emerald-50 border-emerald-200",
  C2: "text-purple-600 bg-purple-50 border-purple-200",
};

interface SpeakingAssessment {
  cefr_level: string;
  band_score: number;
  explanation: string;
}

interface SpeakingTaskCardProps {
  taskId: number;
  question: string;
  timerSeconds: number;
  status: string;
}

function SpeakingTaskCard({ taskId, question, timerSeconds, status }: SpeakingTaskCardProps) {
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
        body: JSON.stringify({
          question,
          transcript: text,
          part: "2",
          cefrLevel: "B2",
          topic: "general",
        }),
      });
      if (!resp.ok) throw new Error("Assessment failed");
      const data = await resp.json();
      setAssessment(data);
      setPhase("done");
    } catch {
      setError("Could not get AI assessment. Please try again.");
      setPhase("idle");
      setTimeLeft(timerSeconds);
    }
  }, [question, timerSeconds]);

  const startRecording = useCallback(() => {
    setError(null);
    setTranscript("");
    setAssessment(null);

    const SpeechRecognition = window.SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in your browser. Please use Chrome or Edge.");
      return;
    }

    let countdownVal = 3;
    setCountdownLeft(countdownVal);
    setPhase("countdown");

    const countdownInterval = setInterval(() => {
      countdownVal--;
      setCountdownLeft(countdownVal);
      if (countdownVal <= 0) {
        clearInterval(countdownInterval);
        beginActualRecording();
      }
    }, 1000);
  }, []);

  const beginActualRecording = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;

    let accumulatedTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          accumulatedTranscript += event.results[i][0].transcript + " ";
        } else {
          interim = event.results[i][0].transcript;
        }
      }
      setTranscript(accumulatedTranscript + interim);
    };

    recognition.onerror = () => {
      setError("Microphone error. Please check your mic permissions.");
      setPhase("idle");
      setTimeLeft(timerSeconds);
    };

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
        recognition.onend = () => {
          stopRecording(accumulatedTranscript);
        };
      }
    }, 1000);
  }, [timerSeconds, stopRecording]);

  const handleManualStop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) {
      const saved = transcript;
      recognitionRef.current.onend = () => stopRecording(saved);
      recognitionRef.current.stop();
    }
  }, [transcript, stopRecording]);

  const reset = useCallback(() => {
    setPhase("idle");
    setTimeLeft(timerSeconds);
    setTranscript("");
    setAssessment(null);
    setError(null);
  }, [timerSeconds]);

  const progressPct = ((timerSeconds - timeLeft) / timerSeconds) * 100;
  const cefrColor = assessment ? (CEFR_COLORS[assessment.cefr_level] ?? "text-gray-600 bg-gray-50 border-gray-200") : "";

  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <Mic className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
        <p className="text-sm font-medium text-amber-900 leading-snug">{question}</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {phase === "idle" && (
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={startRecording} className="bg-amber-600 hover:bg-amber-700 text-white gap-2">
            <Radio className="h-4 w-4" />
            Start Speaking ({timerSeconds}s)
          </Button>
          <span className="text-xs text-muted-foreground">AI will assess your response instantly</span>
        </div>
      )}

      {phase === "countdown" && (
        <div className="flex items-center justify-center py-3">
          <div className="text-center">
            <div className="text-5xl font-bold text-amber-600">{countdownLeft}</div>
            <p className="text-sm text-muted-foreground mt-1">Get ready to speak…</p>
          </div>
        </div>
      )}

      {phase === "recording" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-red-600 font-medium">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Recording — {timeLeft}s remaining
            </div>
            <Button size="sm" variant="outline" onClick={handleManualStop} className="gap-1 text-xs">
              <StopCircle className="h-3.5 w-3.5" />
              Stop Early
            </Button>
          </div>
          <Progress value={progressPct} className="h-1.5 bg-red-100 [&>div]:bg-red-500" />
          {transcript && (
            <p className="text-xs text-muted-foreground italic bg-white rounded p-2 border min-h-[40px]">
              {transcript}
            </p>
          )}
        </div>
      )}

      {phase === "processing" && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Analyzing your response with AI…
        </div>
      )}

      {phase === "done" && assessment && (
        <div className="space-y-3">
          <div className={`rounded-lg border px-4 py-3 ${cefrColor}`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-medium uppercase tracking-wide opacity-70">CEFR Level</span>
                <p className="text-2xl font-bold">{assessment.cefr_level}</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-medium uppercase tracking-wide opacity-70">IELTS Band</span>
                <p className="text-2xl font-bold">{assessment.band_score}</p>
              </div>
            </div>
            <p className="text-sm mt-2 opacity-80">{assessment.explanation}</p>
          </div>
          {transcript && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer hover:text-foreground">Your transcript</summary>
              <p className="mt-1 bg-white rounded p-2 border">{transcript}</p>
            </details>
          )}
          <Button size="sm" variant="outline" onClick={reset} className="gap-1 text-xs">
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

export default function StudyPlanPage() {
  const queryClient = useQueryClient();
  const { data: plan, isLoading: planLoading, error: planError } = useGetStudyPlan();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklySchedule();
  const generatePlan = useGenerateStudyPlan();

  const [showForm, setShowForm] = useState(false);
  const [targetScore, setTargetScore] = useState("6.5");
  const [examDate, setExamDate] = useState("");
  const [studyHours, setStudyHours] = useState("2");
  const [expandedTasks, setExpandedTasks] = useState<Set<number>>(new Set());

  const handleGenerate = async () => {
    await generatePlan.mutateAsync({
      data: {
        targetScore: parseFloat(targetScore),
        examDate: examDate || undefined,
        studyHoursPerDay: parseFloat(studyHours),
        focusSkills: ["reading", "writing", "listening", "speaking"],
      },
    });
    queryClient.invalidateQueries({ queryKey: getGetStudyPlanQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetWeeklyScheduleQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
    setShowForm(false);
  };

  const toggleTask = (id: number) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const noPlan = !planLoading && (planError || !plan);
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-study-plan-title">Study Plan</h1>
          <p className="text-muted-foreground">Paired Skills — alternating Reading+Writing and Listening+Speaking days</p>
        </div>
        <Button variant="outline" onClick={() => setShowForm(!showForm)} data-testid="button-new-plan">
          <Plus className="mr-2 h-4 w-4" />
          {noPlan ? "Create Plan" : "New Plan"}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { key: "reading_writing", label: "Reading & Writing", desc: "Mon · Wed · Fri", icons: [BookOpen, Pen], colors: ["text-blue-500", "text-emerald-500"], bg: "bg-blue-50 border-blue-100" },
          { key: "listening_speaking", label: "Listening & Speaking", desc: "Tue · Thu · Sat", icons: [Headphones, Mic], colors: ["text-purple-500", "text-amber-500"], bg: "bg-purple-50 border-purple-100" },
          { key: "review", label: "Review Day", desc: "Sunday", icons: [Star, CheckCircle], colors: ["text-orange-500", "text-gray-500"], bg: "bg-orange-50 border-orange-100" },
        ].map(({ key, label, desc, icons: Icons, colors, bg }) => (
          <div key={key} className={`rounded-xl border p-3 ${bg}`}>
            <div className="flex items-center gap-2 mb-1">
              {Icons.map((Icon, i) => (
                <Icon key={i} className={`h-4 w-4 ${colors[i]}`} />
              ))}
            </div>
            <p className="text-xs font-semibold">{label}</p>
            <p className="text-xs text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Generate Study Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Target Score</Label>
                <Select value={targetScore} onValueChange={setTargetScore}>
                  <SelectTrigger data-testid="select-plan-target">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Exam Date (optional)</Label>
                <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} data-testid="input-plan-date" />
              </div>
              <div>
                <Label>Hours/Day</Label>
                <Select value={studyHours} onValueChange={setStudyHours}>
                  <SelectTrigger data-testid="select-plan-hours">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["0.5", "1", "1.5", "2", "2.5", "3", "4"].map((h) => (
                      <SelectItem key={h} value={h}>{h}h</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleGenerate} disabled={generatePlan.isPending} data-testid="button-generate-plan">
              {generatePlan.isPending ? "Generating…" : "Generate Plan"}
            </Button>
          </CardContent>
        </Card>
      )}

      {planLoading ? (
        <Skeleton className="h-32" />
      ) : plan ? (
        <Card>
          <CardContent className="p-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Target</p>
                  <p className="font-semibold">{plan.targetScore}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Exam Date</p>
                  <p className="font-semibold">{plan.examDate ? new Date(plan.examDate).toLocaleDateString() : "Not set"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Duration</p>
                  <p className="font-semibold">{plan.totalWeeks} weeks</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Week</p>
                  <p className="font-semibold">{plan.currentWeek} / {plan.totalWeeks}</p>
                </div>
              </div>
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {plan.focusAreas.map((area) => (
                <Badge key={area} variant="secondary" className="capitalize">{area}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground mb-3">No active study plan. Create one to get started!</p>
            <Button onClick={() => setShowForm(true)}>Create Study Plan</Button>
          </CardContent>
        </Card>
      )}

      {weeklyLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : weekly && weekly.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">This Week's Schedule</h2>
          {weekly.map((day) => {
            const isToday = day.tasks.length > 0 && day.tasks[0].scheduledDate?.toString().slice(0, 10) === today;
            const dayTypePrimary = day.tasks.length > 0 ? (day.tasks[0].dayType ?? "reading_writing") : "reading_writing";
            const dtConfig = DAY_TYPE_CONFIG[dayTypePrimary as keyof typeof DAY_TYPE_CONFIG] ?? DAY_TYPE_CONFIG.reading_writing;
            const [Icon1, Icon2] = dtConfig.icons;

            return (
              <Card key={day.dayOfWeek} className={`overflow-hidden ${isToday ? "ring-2 ring-primary/40 shadow-md" : ""}`}>
                <div className={`px-4 py-2.5 border-b flex items-center justify-between ${dtConfig.bg}`}>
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
                    <div className="space-y-2">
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
                                  : "bg-muted/30"
                              }`}
                              onClick={() => isSpeaking && toggleTask(task.id)}
                            >
                              <Badge className={`${skillBadgeColors[task.skill] ?? ""} text-xs shrink-0`} variant="secondary">
                                <Icon className="h-3 w-3 mr-1" />
                                {task.skill}
                              </Badge>
                              <span className="flex-1 truncate font-medium">{task.title}</span>
                              <span className="text-muted-foreground text-xs shrink-0">{task.durationMinutes}m</span>
                              {isSpeaking && (
                                <span className="text-xs text-amber-600 shrink-0">
                                  {task.speakingTimerSeconds}s ▸
                                </span>
                              )}
                              <StatusIcon className={`h-4 w-4 shrink-0 ${
                                task.status === "completed" ? "text-emerald-500" :
                                task.status === "skipped" ? "text-muted-foreground" :
                                "text-amber-500"
                              }`} />
                            </div>
                            {isSpeaking && isExpanded && (
                              <SpeakingTaskCard
                                taskId={task.id}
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
      ) : null}
    </div>
  );
}
