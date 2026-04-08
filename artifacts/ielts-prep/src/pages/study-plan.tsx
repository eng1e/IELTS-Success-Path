import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export default function StudyPlanPage() {
  const queryClient = useQueryClient();
  const { data: plan, isLoading: planLoading, error: planError } = useGetStudyPlan();
  const { data: weekly, isLoading: weeklyLoading } = useGetWeeklySchedule();
  const generatePlan = useGenerateStudyPlan();

  const [showForm, setShowForm] = useState(false);
  const [targetScore, setTargetScore] = useState("6.5");
  const [examDate, setExamDate] = useState("");
  const [studyHours, setStudyHours] = useState("2");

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

  const noPlan = !planLoading && (planError || !plan);
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-study-plan-title">Study Plan</h1>
          <p className="text-muted-foreground">Your personalized IELTS preparation schedule</p>
        </div>
        <Button variant="outline" onClick={() => setShowForm(!showForm)} data-testid="button-new-plan">
          <Plus className="mr-2 h-4 w-4" />
          {noPlan ? "Create Plan" : "New Plan"}
        </Button>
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
              {generatePlan.isPending ? "Generating..." : "Generate Plan"}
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
            <div className="mt-3 flex gap-2">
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
            <p className="text-muted-foreground">No active study plan. Create one to get started!</p>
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
            const isToday = day.tasks.length > 0 && day.tasks[0].scheduledDate === today;
            return (
              <Card key={day.dayOfWeek} className={isToday ? "ring-2 ring-primary/30" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{day.dayName}</span>
                      {isToday && <Badge className="text-xs">Today</Badge>}
                    </div>
                    <span className="text-sm text-muted-foreground">{day.totalMinutes} min</span>
                  </div>
                  {day.tasks.length > 0 ? (
                    <div className="space-y-2">
                      {day.tasks.map((task) => {
                        const Icon = skillIcons[task.skill] ?? BookOpen;
                        const StatusIcon = statusIcons[task.status] ?? Clock;
                        return (
                          <div key={task.id} className="flex items-center gap-3 text-sm p-2 rounded bg-muted/30" data-testid={`task-${task.id}`}>
                            <Badge className={`${skillBadgeColors[task.skill] ?? ""} text-xs`} variant="secondary">
                              <Icon className="h-3 w-3 mr-1" />
                              {task.skill}
                            </Badge>
                            <span className="flex-1 truncate">{task.title}</span>
                            <span className="text-muted-foreground">{task.durationMinutes}m</span>
                            <StatusIcon className={`h-4 w-4 ${
                              task.status === "completed" ? "text-emerald-500" :
                              task.status === "skipped" ? "text-muted-foreground" :
                              "text-amber-500"
                            }`} />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No tasks scheduled</p>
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
