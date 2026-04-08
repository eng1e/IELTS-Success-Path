import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import {
  db,
  studyTasksTable,
  usersTable,
  userBadgesTable,
  badgesTable,
  activityLogTable,
} from "@workspace/db";
import {
  ListTasksQueryParams,
  ListTasksResponse,
  CompleteTaskParams,
  CompleteTaskBody,
  CompleteTaskResponse,
  SkipTaskParams,
  SkipTaskResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

const XP_PER_LEVEL = 500;

router.get("/tasks", async (req, res): Promise<void> => {
  const params = ListTasksQueryParams.safeParse(req.query);

  const conditions = [eq(studyTasksTable.userId, DEFAULT_USER_ID)];
  if (params.success && params.data.status) {
    conditions.push(eq(studyTasksTable.status, params.data.status));
  }
  if (params.success && params.data.skill) {
    conditions.push(eq(studyTasksTable.skill, params.data.skill));
  }
  if (params.success && params.data.date) {
    const dateStr = params.data.date instanceof Date
      ? params.data.date.toISOString().split("T")[0]
      : String(params.data.date);
    conditions.push(eq(studyTasksTable.scheduledDate, dateStr));
  }

  const tasks = await db
    .select()
    .from(studyTasksTable)
    .where(and(...conditions))
    .orderBy(studyTasksTable.scheduledDate);

  res.json(
    ListTasksResponse.parse(
      tasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        skill: t.skill,
        taskType: t.taskType,
        durationMinutes: t.durationMinutes,
        xpReward: t.xpReward,
        status: t.status,
        scheduledDate: t.scheduledDate,
        completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      })),
    ),
  );
});

router.post("/tasks/:taskId/complete", async (req, res): Promise<void> => {
  const params = CompleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CompleteTaskBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [task] = await db
    .select()
    .from(studyTasksTable)
    .where(eq(studyTasksTable.id, params.data.taskId));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const [updatedTask] = await db
    .update(studyTasksTable)
    .set({ status: "completed", completedAt: new Date() })
    .where(eq(studyTasksTable.id, params.data.taskId))
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  const today = new Date().toISOString().split("T")[0];
  let streakBonus = 0;
  let newStreak = user.currentStreak;

  if (user.lastActiveDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    if (user.lastActiveDate === yesterdayStr) {
      newStreak = user.currentStreak + 1;
      streakBonus = Math.min(newStreak * 5, 50);
    } else {
      newStreak = 1;
    }
  }

  const totalXpEarned = task.xpReward + streakBonus;
  const newTotalXp = user.totalXp + totalXpEarned;
  const newLevel = Math.floor(newTotalXp / XP_PER_LEVEL) + 1;
  const levelUp = newLevel > user.level;

  await db
    .update(usersTable)
    .set({
      totalXp: newTotalXp,
      level: newLevel,
      currentStreak: newStreak,
      longestStreak: Math.max(user.longestStreak, newStreak),
      lastActiveDate: today,
    })
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  await db.insert(activityLogTable).values({
    userId: DEFAULT_USER_ID,
    type: "task_completed",
    title: `Completed: ${task.title}`,
    description: `Earned ${totalXpEarned} XP for completing ${task.skill} practice`,
    xpEarned: totalXpEarned,
  });

  if (levelUp) {
    await db.insert(activityLogTable).values({
      userId: DEFAULT_USER_ID,
      type: "level_up",
      title: `Level Up! You are now Level ${newLevel}`,
      description: `Congratulations on reaching Level ${newLevel}!`,
      xpEarned: 0,
    });
  }

  const newBadges: Array<{
    id: number;
    name: string;
    description: string;
    icon: string;
    category: string;
    earned: boolean;
    earnedAt: string | null;
    progress: number;
    target: number;
  }> = [];

  const allBadges = await db.select().from(badgesTable);
  for (const badge of allBadges) {
    const [ub] = await db
      .select()
      .from(userBadgesTable)
      .where(
        and(
          eq(userBadgesTable.userId, DEFAULT_USER_ID),
          eq(userBadgesTable.badgeId, badge.id),
        ),
      );

    if (ub && ub.earned) continue;

    let progress = 0;
    if (badge.category === "streak") {
      progress = newStreak;
    } else if (badge.category === "milestone") {
      const completedCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(studyTasksTable)
        .where(
          and(
            eq(studyTasksTable.userId, DEFAULT_USER_ID),
            eq(studyTasksTable.status, "completed"),
          ),
        );
      progress = completedCount[0].count;
    }

    if (ub) {
      if (progress >= badge.targetValue && !ub.earned) {
        await db
          .update(userBadgesTable)
          .set({ progress, earned: true, earnedAt: new Date() })
          .where(eq(userBadgesTable.id, ub.id));
        newBadges.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          category: badge.category,
          earned: true,
          earnedAt: new Date().toISOString(),
          progress,
          target: badge.targetValue,
        });
      } else {
        await db
          .update(userBadgesTable)
          .set({ progress })
          .where(eq(userBadgesTable.id, ub.id));
      }
    } else {
      const earned = progress >= badge.targetValue;
      await db.insert(userBadgesTable).values({
        userId: DEFAULT_USER_ID,
        badgeId: badge.id,
        progress,
        earned,
        earnedAt: earned ? new Date() : null,
      });
      if (earned) {
        newBadges.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          category: badge.category,
          earned: true,
          earnedAt: new Date().toISOString(),
          progress,
          target: badge.targetValue,
        });
      }
    }
  }

  res.json(
    CompleteTaskResponse.parse({
      task: {
        id: updatedTask.id,
        title: updatedTask.title,
        description: updatedTask.description,
        skill: updatedTask.skill,
        taskType: updatedTask.taskType,
        durationMinutes: updatedTask.durationMinutes,
        xpReward: updatedTask.xpReward,
        status: updatedTask.status,
        scheduledDate: updatedTask.scheduledDate,
        completedAt: updatedTask.completedAt
          ? updatedTask.completedAt.toISOString()
          : null,
      },
      xpEarned: totalXpEarned,
      streakBonus,
      newBadges,
      levelUp,
    }),
  );
});

router.post("/tasks/:taskId/skip", async (req, res): Promise<void> => {
  const params = SkipTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .update(studyTasksTable)
    .set({ status: "skipped" })
    .where(eq(studyTasksTable.id, params.data.taskId))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(
    SkipTaskResponse.parse({
      id: task.id,
      title: task.title,
      description: task.description,
      skill: task.skill,
      taskType: task.taskType,
      durationMinutes: task.durationMinutes,
      xpReward: task.xpReward,
      status: task.status,
      scheduledDate: task.scheduledDate,
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    }),
  );
});

export default router;
