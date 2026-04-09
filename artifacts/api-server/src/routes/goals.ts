import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, userGoalsTable, studyPlansTable, studyTasksTable } from "@workspace/db";
import { buildSmartStudyPlan } from "./study-plan-engine";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

const VALID_CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

router.get("/goals", async (_req, res): Promise<void> => {
  const [goal] = await db
    .select()
    .from(userGoalsTable)
    .where(eq(userGoalsTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(userGoalsTable.createdAt))
    .limit(1);

  if (!goal) {
    res.status(404).json({ error: "No goal set yet" });
    return;
  }

  const today = new Date();
  const examDay = new Date(goal.examDate);
  const daysRemaining = Math.max(0, Math.ceil((examDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));

  res.json({
    id: goal.id,
    examDate: goal.examDate,
    targetBandScore: goal.targetBandScore,
    currentCefrLevel: goal.currentCefrLevel,
    weeklyStudyHours: goal.weeklyStudyHours,
    studyPlanId: goal.studyPlanId,
    daysRemaining,
    createdAt: goal.createdAt.toISOString(),
  });
});

router.post("/goals", async (req, res): Promise<void> => {
  const body = req.body as {
    examDate: string;
    targetBandScore: number;
    currentCefrLevel: string;
    weeklyStudyHours?: number;
  };
  const { examDate, targetBandScore, currentCefrLevel } = body;
  const weeklyStudyHours = body.weeklyStudyHours ?? 10;

  if (!examDate || typeof targetBandScore !== "number" || !VALID_CEFR.includes(currentCefrLevel)) {
    res.status(400).json({ error: "examDate, targetBandScore, and a valid currentCefrLevel (A1-C2) are required" });
    return;
  }

  await db
    .update(studyPlansTable)
    .set({ status: "paused" })
    .where(and(eq(studyPlansTable.userId, DEFAULT_USER_ID), eq(studyPlansTable.status, "active")));

  const today = new Date();
  const examDay = new Date(examDate);
  const diffDays = Math.max(7, Math.ceil((examDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
  const totalWeeks = Math.ceil(diffDays / 7);

  const [plan] = await db
    .insert(studyPlansTable)
    .values({
      userId: DEFAULT_USER_ID,
      targetScore: targetBandScore,
      examDate,
      totalWeeks,
      focusAreas: ["reading", "writing", "listening", "speaking"],
      status: "active",
      currentCefrLevel,
      phase: 1,
    })
    .returning();

  const tasks = buildSmartStudyPlan({
    planId: plan.id,
    userId: DEFAULT_USER_ID,
    examDate,
    targetBandScore,
    currentCefrLevel,
    weeklyStudyHours,
    totalWeeks,
  });

  if (tasks.length > 0) {
    await db.insert(studyTasksTable).values(tasks);
  }

  await db.insert(userGoalsTable).values({
    userId: DEFAULT_USER_ID,
    examDate,
    targetBandScore,
    currentCefrLevel,
    weeklyStudyHours,
    studyPlanId: plan.id,
  });

  const today2 = new Date();
  const daysRemaining = Math.max(0, Math.ceil((examDay.getTime() - today2.getTime()) / (1000 * 60 * 60 * 24)));

  res.status(201).json({
    goalCreated: true,
    planId: plan.id,
    totalWeeks,
    tasksGenerated: tasks.length,
    daysRemaining,
    currentCefrLevel,
    targetBandScore,
    examDate,
  });
});

export default router;
