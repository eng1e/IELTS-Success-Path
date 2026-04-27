import { Link } from "wouter";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetDashboardSummary,
  useGetSkillProgress,
  useGetRecentActivity,
} from "@workspace/api-client-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid,
} from "recharts";
import {
  Target,
  Calendar,
  Flame,
  TrendingUp,
  BookOpen,
  Pen,
  Headphones,
  Mic,
  CheckCircle,
  Clock,
  ArrowRight,
  Zap,
} from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const skillIcons: Record<string, typeof BookOpen> = {
  reading: BookOpen,
  writing: Pen,
  listening: Headphones,
  speaking: Mic,
};

const skillColors: Record<string, string> = {
  reading: "text-blue-600 bg-blue-50",
  writing: "text-emerald-600 bg-emerald-50",
  listening: "text-purple-600 bg-purple-50",
  speaking: "text-amber-600 bg-amber-50",
};

interface SpeakingSession {
  id: number;
  bandScore: number;
  currentLevel: string;
  part: number;
  topic: string;
  createdAt: string;
}

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: skills, isLoading: skillsLoading } = useGetSkillProgress();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const [speakingHistory, setSpeakingHistory] = useState<SpeakingSession[]>([]);

  useEffect(() => {
    fetch(`${BASE_URL}/api/speaking-sessions/1`)
      .then((r) => r.json())
      .then((data) => setSpeakingHistory(Array.isArray(data) ? data.slice(0, 15).reverse() : []))
      .catch(() => {});
  }, []);

  if (summaryLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
          <p className="text-muted-foreground">Track your IELTS preparation progress</p>
        </div>
        <Link href="/diagnostic">
          <Button data-testid="button-start-diagnostic">
            Take Diagnostic Test
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-50">
                <Target className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Target Score</p>
                <p className="text-2xl font-bold" data-testid="text-target-score">{summary?.targetScore ?? "-"}</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">Estimated: {summary?.estimatedScore ?? "-"}</p>
              <Progress
                value={((summary?.estimatedScore ?? 0) / (summary?.targetScore ?? 9)) * 100}
                className="mt-1 h-1.5"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-amber-50">
                <Flame className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Current Streak</p>
                <p className="text-2xl font-bold" data-testid="text-streak">{summary?.currentStreak ?? 0} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-emerald-50">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Tasks</p>
                <p className="text-2xl font-bold" data-testid="text-today-tasks">
                  {summary?.todayTasksCompleted ?? 0}/{summary?.todayTasksTotal ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-purple-50">
                <Calendar className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Days Until Exam</p>
                <p className="text-2xl font-bold" data-testid="text-days-until-exam">
                  {summary?.daysUntilExam != null ? summary.daysUntilExam : "Not set"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {!skillsLoading && skills && skills.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {skills.map((skill) => {
            const Icon = skillIcons[skill.skill] ?? BookOpen;
            const colorClass = skillColors[skill.skill] ?? "text-gray-600 bg-gray-50";
            const progress = skill.totalTasks > 0 ? (skill.tasksCompleted / skill.totalTasks) * 100 : 0;
            const barColors: Record<string, string> = {
              reading: "[&>div]:bg-blue-500",
              writing: "[&>div]:bg-emerald-500",
              listening: "[&>div]:bg-purple-500",
              speaking: "[&>div]:bg-amber-500",
            };
            return (
              <Card key={skill.skill} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`p-1.5 rounded-md ${colorClass}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="font-semibold capitalize text-sm">{skill.skill}</span>
                  </div>
                  <Progress value={progress} className={`h-1.5 mb-1.5 ${barColors[skill.skill] ?? ""}`} />
                  <div className="flex justify-between items-baseline">
                    <span className="text-xl font-bold">{skill.tasksCompleted}</span>
                    <span className="text-xs text-muted-foreground">/ {skill.totalTasks} tasks</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{skill.studyMinutes} min studied</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Skill Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              {skillsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {skills?.map((skill) => {
                    const Icon = skillIcons[skill.skill] ?? BookOpen;
                    const colorClass = skillColors[skill.skill] ?? "text-gray-600 bg-gray-50";
                    const progress = skill.totalTasks > 0
                      ? (skill.tasksCompleted / skill.totalTasks) * 100
                      : 0;
                    return (
                      <div key={skill.skill} className="flex items-center gap-4" data-testid={`card-skill-${skill.skill}`}>
                        <div className={`p-2 rounded-lg ${colorClass}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium capitalize text-sm">{skill.skill}</span>
                            <span className="text-sm text-muted-foreground">
                              {skill.currentScore} / {skill.targetScore}
                            </span>
                          </div>
                          <Progress value={progress} className="h-2" />
                          <div className="flex justify-between mt-1">
                            <span className="text-xs text-muted-foreground">
                              {skill.tasksCompleted}/{skill.totalTasks} tasks
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {skill.studyMinutes} min studied
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {!summary?.todayTasksTotal && (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center">
                <p className="text-muted-foreground mb-3">No study plan yet. Create one to start your journey!</p>
                <Link href="/study-plan">
                  <Button data-testid="button-create-plan">Create Study Plan</Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {speakingHistory.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Speaking Band Score Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={speakingHistory.map((s, i) => ({
                      name: `#${i + 1}`,
                      band: s.bandScore,
                      date: new Date(s.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis domain={[3, 9]} tickCount={7} tick={{ fontSize: 10 }} />
                      <Tooltip
                        formatter={(v: number) => [`Band ${v}`, "Score"]}
                        labelFormatter={(l) => `Session: ${l}`}
                      />
                      <ReferenceLine y={summary?.targetScore ?? 7} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "Target", fontSize: 10, fill: "#f59e0b" }} />
                      <Line
                        type="monotone"
                        dataKey="band"
                        stroke="#6366f1"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "#6366f1" }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-5 rounded bg-indigo-500 inline-block" /> Band Score
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-px w-5 border-t-2 border-dashed border-amber-500 inline-block" /> Target
                  </span>
                  <span className="ml-auto font-medium text-foreground">
                    Latest: Band {speakingHistory[speakingHistory.length - 1]?.bandScore ?? "—"}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : activity && activity.length > 0 ? (
              <div className="space-y-3">
                {activity.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="flex items-start gap-3 text-sm" data-testid={`activity-${entry.id}`}>
                    <div className="mt-0.5">
                      {entry.type === "task_completed" && <CheckCircle className="h-4 w-4 text-emerald-500" />}
                      {entry.type === "level_up" && <TrendingUp className="h-4 w-4 text-blue-500" />}
                      {entry.type === "badge_earned" && <Target className="h-4 w-4 text-amber-500" />}
                      {entry.type === "streak_milestone" && <Flame className="h-4 w-4 text-orange-500" />}
                      {entry.type === "diagnostic_completed" && <BookOpen className="h-4 w-4 text-purple-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{entry.title}</p>
                      {entry.xpEarned > 0 && (
                        <Badge variant="secondary" className="text-xs mt-1">+{entry.xpEarned} XP</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No activity yet. Start studying!</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-center">
        <div className="flex gap-3">
          <Link href="/study-plan">
            <Button variant="outline" data-testid="link-study-plan">View Study Plan</Button>
          </Link>
          <Link href="/achievements">
            <Button variant="outline" data-testid="link-achievements">View Achievements</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
