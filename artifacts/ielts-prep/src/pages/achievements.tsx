import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetGamificationStats,
  useGetBadges,
  useGetLeaderboard,
  useGetStreakCalendar,
} from "@workspace/api-client-react";
import {
  Trophy,
  Flame,
  Zap,
  Star,
  Target,
  Clock,
  Award,
  Crown,
  Medal,
} from "lucide-react";

export default function AchievementsPage() {
  const { data: stats, isLoading: statsLoading } = useGetGamificationStats();
  const { data: badges, isLoading: badgesLoading } = useGetBadges();
  const { data: leaderboard, isLoading: leaderboardLoading } = useGetLeaderboard();
  const { data: calendar, isLoading: calendarLoading } = useGetStreakCalendar();

  const xpProgress = stats ? ((stats.totalXp % 500) / 500) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-achievements-title">Achievements</h1>
        <p className="text-muted-foreground">Track your rewards, badges, and streak</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : stats ? (
        <>
          <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-muted-foreground">Level {stats.level}</p>
                  <p className="text-3xl font-bold" data-testid="text-total-xp">{stats.totalXp} XP</p>
                </div>
                <div className="p-3 rounded-full bg-primary/10">
                  <Star className="h-8 w-8 text-primary" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Level {stats.level}</span>
                  <span>{stats.xpToNextLevel} XP to Level {stats.level + 1}</span>
                </div>
                <Progress value={xpProgress} className="h-3" />
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Flame className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Current Streak</p>
                  <p className="text-xl font-bold">{stats.currentStreak}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Zap className="h-5 w-5 text-amber-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Best Streak</p>
                  <p className="text-xl font-bold">{stats.longestStreak}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Target className="h-5 w-5 text-emerald-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Tasks Done</p>
                  <p className="text-xl font-bold">{stats.tasksCompleted}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Clock className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Study Time</p>
                  <p className="text-xl font-bold">{Math.round(stats.totalStudyMinutes / 60)}h</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {calendarLoading ? (
        <Skeleton className="h-32" />
      ) : calendar ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Flame className="h-5 w-5" />
              Streak Calendar (Last 90 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {calendar.map((day) => (
                <div
                  key={day.date}
                  className={`w-3 h-3 rounded-sm ${
                    day.active
                      ? day.studyMinutes > 60
                        ? "bg-emerald-600"
                        : day.studyMinutes > 30
                          ? "bg-emerald-400"
                          : "bg-emerald-200"
                      : "bg-muted"
                  }`}
                  title={`${day.date}: ${day.studyMinutes}min, ${day.tasksCompleted} tasks`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
              <span>Less</span>
              <div className="w-3 h-3 rounded-sm bg-muted" />
              <div className="w-3 h-3 rounded-sm bg-emerald-200" />
              <div className="w-3 h-3 rounded-sm bg-emerald-400" />
              <div className="w-3 h-3 rounded-sm bg-emerald-600" />
              <span>More</span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Award className="h-5 w-5" />
              Badges
            </CardTitle>
          </CardHeader>
          <CardContent>
            {badgesLoading ? (
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
              </div>
            ) : badges ? (
              <div className="grid grid-cols-2 gap-3">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`p-3 rounded-lg border text-center ${
                      badge.earned ? "bg-amber-50 border-amber-200" : "bg-muted/30 opacity-60"
                    }`}
                    data-testid={`badge-${badge.id}`}
                  >
                    <div className="text-2xl mb-1">
                      {badge.earned ? <Trophy className="h-6 w-6 text-amber-500 mx-auto" /> : <Medal className="h-6 w-6 text-muted-foreground mx-auto" />}
                    </div>
                    <p className="font-medium text-sm">{badge.name}</p>
                    <p className="text-xs text-muted-foreground">{badge.description}</p>
                    {!badge.earned && (
                      <Progress value={(badge.progress / badge.target) * 100} className="h-1 mt-2" />
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Crown className="h-5 w-5" />
              Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboardLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : leaderboard && leaderboard.length > 0 ? (
              <div className="space-y-2">
                {leaderboard.map((entry) => (
                  <div
                    key={entry.rank}
                    className={`flex items-center gap-3 p-3 rounded-lg ${
                      entry.isCurrentUser ? "bg-primary/10 ring-1 ring-primary/20" : "bg-muted/30"
                    }`}
                    data-testid={`leaderboard-${entry.rank}`}
                  >
                    <span className={`font-bold text-lg w-8 text-center ${
                      entry.rank === 1 ? "text-amber-500" :
                      entry.rank === 2 ? "text-slate-400" :
                      entry.rank === 3 ? "text-amber-700" : "text-muted-foreground"
                    }`}>
                      {entry.rank}
                    </span>
                    <div className="flex-1">
                      <div className="font-medium flex items-center gap-1">{entry.name} {entry.isCurrentUser && <Badge className="text-xs">You</Badge>}</div>
                      <p className="text-xs text-muted-foreground">Level {entry.level}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{entry.totalXp} XP</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Flame className="h-3 w-3" />
                        {entry.streak}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
