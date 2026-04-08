import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useListTasks,
  useCompleteTask,
  useSkipTask,
  getListTasksQueryKey,
  getGetGamificationStatsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  BookOpen,
  Pen,
  Headphones,
  Mic,
  CheckCircle,
  SkipForward,
  Clock,
  Zap,
  Star,
} from "lucide-react";

const skillIcons: Record<string, typeof BookOpen> = {
  reading: BookOpen,
  writing: Pen,
  listening: Headphones,
  speaking: Mic,
};

const skillColors: Record<string, string> = {
  reading: "bg-blue-100 text-blue-700",
  writing: "bg-emerald-100 text-emerald-700",
  listening: "bg-purple-100 text-purple-700",
  speaking: "bg-amber-100 text-amber-700",
};

export default function TasksPage() {
  const [tab, setTab] = useState("pending");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: tasks, isLoading } = useListTasks(
    tab !== "all" ? { status: tab as "pending" | "completed" | "skipped" } : {},
  );

  const completeTask = useCompleteTask();
  const skipTask = useSkipTask();

  const handleComplete = async (taskId: number, durationMinutes: number) => {
    const result = await completeTask.mutateAsync({
      taskId,
      data: { timeSpentMinutes: durationMinutes },
    });

    toast({
      title: `+${result.xpEarned} XP earned!`,
      description: result.streakBonus > 0
        ? `Includes ${result.streakBonus} XP streak bonus!`
        : "Keep going!",
    });

    if (result.levelUp) {
      toast({ title: "Level Up!", description: "Congratulations on reaching a new level!" });
    }

    if (result.newBadges.length > 0) {
      result.newBadges.forEach((badge) => {
        toast({ title: `Badge Earned: ${badge.name}`, description: badge.description });
      });
    }

    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetGamificationStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const handleSkip = async (taskId: number) => {
    await skipTask.mutateAsync({ taskId, data: undefined as never });
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-tasks-title">Study Tasks</h1>
        <p className="text-muted-foreground">Manage and complete your daily study tasks</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="pending" data-testid="tab-pending">Pending</TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed">Completed</TabsTrigger>
          <TabsTrigger value="skipped" data-testid="tab-skipped">Skipped</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
            </div>
          ) : tasks && tasks.length > 0 ? (
            <div className="space-y-3">
              {tasks.map((task) => {
                const Icon = skillIcons[task.skill] ?? BookOpen;
                return (
                  <Card key={task.id} data-testid={`task-card-${task.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg ${skillColors[task.skill] ?? "bg-gray-100"}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium">{task.title}</h3>
                            <Badge variant="outline" className="text-xs capitalize">{task.taskType.replace("_", " ")}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{task.description}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {task.durationMinutes} min
                            </span>
                            <span className="flex items-center gap-1">
                              <Zap className="h-3 w-3" />
                              {task.xpReward} XP
                            </span>
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3" />
                              {new Date(task.scheduledDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        {task.status === "pending" && (
                          <div className="flex gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSkip(task.id)}
                              disabled={skipTask.isPending}
                              data-testid={`button-skip-${task.id}`}
                            >
                              <SkipForward className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleComplete(task.id, task.durationMinutes)}
                              disabled={completeTask.isPending}
                              data-testid={`button-complete-${task.id}`}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Done
                            </Button>
                          </div>
                        )}
                        {task.status === "completed" && (
                          <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">
                  {tab === "pending" ? "No pending tasks. Great job!" : `No ${tab} tasks.`}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
