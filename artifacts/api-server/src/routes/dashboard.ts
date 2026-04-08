import { Router, type IRouter } from "express";
import { eq, and, sql, gte, desc } from "drizzle-orm";
import {
  db,
  usersTable,
  studyTasksTable,
  studyPlansTable,
  diagnosticResultsTable,
  activityLogTable,
} from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetSkillProgressResponse,
  GetRecentActivityResponse,
  GetStreakCalendarResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const today = new Date().toISOString().split("T")[0];

  const [todayTotal] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studyTasksTable)
    .where(
      and(
        eq(studyTasksTable.userId, DEFAULT_USER_ID),
        eq(studyTasksTable.scheduledDate, today),
      ),
    );

  const [todayCompleted] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studyTasksTable)
    .where(
      and(
        eq(studyTasksTable.userId, DEFAULT_USER_ID),
        eq(studyTasksTable.scheduledDate, today),
        eq(studyTasksTable.status, "completed"),
      ),
    );

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().split("T")[0];

  const [weeklyMinutes] = await db
    .select({
      total: sql<number>`coalesce(sum(${studyTasksTable.durationMinutes}), 0)::int`,
    })
    .from(studyTasksTable)
    .where(
      and(
        eq(studyTasksTable.userId, DEFAULT_USER_ID),
        eq(studyTasksTable.status, "completed"),
        gte(studyTasksTable.scheduledDate, weekAgoStr),
      ),
    );

  const [plan] = await db
    .select()
    .from(studyPlansTable)
    .where(
      and(
        eq(studyPlansTable.userId, DEFAULT_USER_ID),
        eq(studyPlansTable.status, "active"),
      ),
    );

  let daysUntilExam: number | null = null;
  let completionPercentage = 0;

  const examDateStr = plan?.examDate ?? user.examDate;
  if (examDateStr) {
    const examDate = new Date(examDateStr);
    const now = new Date();
    daysUntilExam = Math.ceil(
      (examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  if (plan) {

    const [totalTasks] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(studyTasksTable)
      .where(eq(studyTasksTable.userId, DEFAULT_USER_ID));

    const [completedTasks] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.status, "completed"),
        ),
      );

    completionPercentage =
      totalTasks.count > 0
        ? Math.round((completedTasks.count / totalTasks.count) * 100)
        : 0;
  }

  const latestResult = await db
    .select()
    .from(diagnosticResultsTable)
    .where(eq(diagnosticResultsTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(diagnosticResultsTable.completedAt))
    .limit(1);

  const estimatedScore =
    latestResult.length > 0 ? latestResult[0].overallScore : 5.0;

  res.json(
    GetDashboardSummaryResponse.parse({
      currentLevel: user.currentLevel,
      targetScore: user.targetScore,
      estimatedScore,
      daysUntilExam,
      completionPercentage,
      todayTasksTotal: todayTotal.count,
      todayTasksCompleted: todayCompleted.count,
      weeklyStudyMinutes: weeklyMinutes.total,
      currentStreak: user.currentStreak,
    }),
  );
});

router.get("/dashboard/skill-progress", async (_req, res): Promise<void> => {
  const skills = ["reading", "writing", "listening", "speaking"];
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  const latestResult = await db
    .select()
    .from(diagnosticResultsTable)
    .where(eq(diagnosticResultsTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(diagnosticResultsTable.completedAt))
    .limit(1);

  const scoreMap: Record<string, number> = {
    reading: 5.0,
    writing: 5.0,
    listening: 5.0,
    speaking: 5.0,
  };

  if (latestResult.length > 0) {
    scoreMap.reading = latestResult[0].readingScore;
    scoreMap.writing = latestResult[0].writingScore;
    scoreMap.listening = latestResult[0].listeningScore;
    scoreMap.speaking = latestResult[0].speakingScore;
  }

  const result = [];
  for (const skill of skills) {
    const [totalCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.skill, skill),
        ),
      );

    const [completedCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.skill, skill),
          eq(studyTasksTable.status, "completed"),
        ),
      );

    const [minutesResult] = await db
      .select({
        total: sql<number>`coalesce(sum(${studyTasksTable.durationMinutes}), 0)::int`,
      })
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.skill, skill),
          eq(studyTasksTable.status, "completed"),
        ),
      );

    result.push({
      skill,
      currentScore: scoreMap[skill],
      targetScore: user?.targetScore ?? 6.5,
      improvement: 0,
      tasksCompleted: completedCount.count,
      totalTasks: totalCount.count,
      studyMinutes: minutesResult.total,
    });
  }

  res.json(GetSkillProgressResponse.parse(result));
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const activities = await db
    .select()
    .from(activityLogTable)
    .where(eq(activityLogTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(activityLogTable.createdAt))
    .limit(20);

  res.json(
    GetRecentActivityResponse.parse(
      activities.map((a) => ({
        id: a.id,
        type: a.type,
        title: a.title,
        description: a.description,
        xpEarned: a.xpEarned,
        createdAt: a.createdAt.toISOString(),
      })),
    ),
  );
});

router.get("/dashboard/streak-calendar", async (_req, res): Promise<void> => {
  const today = new Date();
  const days = [];

  for (let i = 89; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];

    const [completedTasks] = await db
      .select({
        count: sql<number>`count(*)::int`,
        minutes: sql<number>`coalesce(sum(${studyTasksTable.durationMinutes}), 0)::int`,
      })
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
          eq(studyTasksTable.status, "completed"),
        ),
      );

    days.push({
      date: dateStr,
      studyMinutes: completedTasks.minutes,
      tasksCompleted: completedTasks.count,
      active: completedTasks.count > 0,
    });
  }

  res.json(GetStreakCalendarResponse.parse(days));
});

export default router;
