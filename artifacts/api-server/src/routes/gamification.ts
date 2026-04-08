import { Router, type IRouter } from "express";
import { eq, and, sql, desc } from "drizzle-orm";
import {
  db,
  usersTable,
  badgesTable,
  userBadgesTable,
  studyTasksTable,
} from "@workspace/db";
import {
  GetGamificationStatsResponse,
  GetBadgesResponse,
  GetLeaderboardResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;
const XP_PER_LEVEL = 500;

router.get("/gamification/stats", async (_req, res): Promise<void> => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [completedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studyTasksTable)
    .where(
      and(
        eq(studyTasksTable.userId, DEFAULT_USER_ID),
        eq(studyTasksTable.status, "completed"),
      ),
    );

  const [totalMinutes] = await db
    .select({
      total: sql<number>`coalesce(sum(${studyTasksTable.durationMinutes}), 0)::int`,
    })
    .from(studyTasksTable)
    .where(
      and(
        eq(studyTasksTable.userId, DEFAULT_USER_ID),
        eq(studyTasksTable.status, "completed"),
      ),
    );

  const [badgeCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(userBadgesTable)
    .where(
      and(
        eq(userBadgesTable.userId, DEFAULT_USER_ID),
        eq(userBadgesTable.earned, true),
      ),
    );

  res.json(
    GetGamificationStatsResponse.parse({
      totalXp: user.totalXp,
      level: user.level,
      xpToNextLevel: XP_PER_LEVEL - (user.totalXp % XP_PER_LEVEL),
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      tasksCompleted: completedCount.count,
      totalStudyMinutes: totalMinutes.total,
      badgesEarned: badgeCount.count,
      rank: 1,
    }),
  );
});

router.get("/gamification/badges", async (_req, res): Promise<void> => {
  const allBadges = await db.select().from(badgesTable);
  const userBadges = await db
    .select()
    .from(userBadgesTable)
    .where(eq(userBadgesTable.userId, DEFAULT_USER_ID));

  const badgeMap = new Map(userBadges.map((ub) => [ub.badgeId, ub]));

  res.json(
    GetBadgesResponse.parse(
      allBadges.map((b) => {
        const ub = badgeMap.get(b.id);
        return {
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          category: b.category,
          earned: ub?.earned ?? false,
          earnedAt: ub?.earnedAt ? ub.earnedAt.toISOString() : null,
          progress: ub?.progress ?? 0,
          target: b.targetValue,
        };
      }),
    ),
  );
});

router.get("/gamification/leaderboard", async (_req, res): Promise<void> => {
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.totalXp))
    .limit(10);

  res.json(
    GetLeaderboardResponse.parse(
      users.map((u, index) => ({
        rank: index + 1,
        name: u.name,
        totalXp: u.totalXp,
        level: u.level,
        streak: u.currentStreak,
        isCurrentUser: u.id === DEFAULT_USER_ID,
      })),
    ),
  );
});

export default router;
