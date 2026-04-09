import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, studyPlansTable, studyTasksTable, userGoalsTable } from "@workspace/db";
import {
  GetStudyPlanResponse,
  GenerateStudyPlanBody,
  GetWeeklyScheduleResponse,
} from "@workspace/api-zod";
import { buildSmartStudyPlan } from "./study-plan-engine";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

router.get("/study-plan", async (_req, res): Promise<void> => {
  const [plan] = await db
    .select()
    .from(studyPlansTable)
    .where(and(eq(studyPlansTable.userId, DEFAULT_USER_ID), eq(studyPlansTable.status, "active")));

  if (!plan) {
    res.status(404).json({ error: "No active study plan found" });
    return;
  }

  res.json(
    GetStudyPlanResponse.parse({
      id: plan.id,
      targetScore: plan.targetScore,
      examDate: plan.examDate,
      totalWeeks: plan.totalWeeks,
      currentWeek: plan.currentWeek,
      focusAreas: plan.focusAreas,
      status: plan.status,
      createdAt: plan.createdAt.toISOString(),
    }),
  );
});

router.post("/study-plan", async (req, res): Promise<void> => {
  const parsed = GenerateStudyPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db
    .update(studyPlansTable)
    .set({ status: "paused" })
    .where(and(eq(studyPlansTable.userId, DEFAULT_USER_ID), eq(studyPlansTable.status, "active")));

  let totalWeeks = 8;
  if (parsed.data.examDate) {
    const examDate = parsed.data.examDate instanceof Date ? parsed.data.examDate : new Date(parsed.data.examDate as string);
    const now = new Date();
    const diffDays = Math.ceil((examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    totalWeeks = Math.max(1, Math.ceil(diffDays / 7));
  }

  const focusSkills = parsed.data.focusSkills?.length
    ? parsed.data.focusSkills
    : ["reading", "writing", "listening", "speaking"];

  const examDateStr = parsed.data.examDate
    ? (parsed.data.examDate instanceof Date
        ? parsed.data.examDate.toISOString().split("T")[0]
        : String(parsed.data.examDate))
    : new Date(Date.now() + totalWeeks * 7 * 86400000).toISOString().split("T")[0];

  const [plan] = await db
    .insert(studyPlansTable)
    .values({
      userId: DEFAULT_USER_ID,
      targetScore: parsed.data.targetScore,
      examDate: examDateStr,
      totalWeeks,
      focusAreas: focusSkills,
      status: "active",
      currentCefrLevel: "B1",
      phase: 1,
    })
    .returning();

  const tasks = buildSmartStudyPlan({
    planId: plan.id,
    userId: DEFAULT_USER_ID,
    examDate: examDateStr,
    targetBandScore: parsed.data.targetScore,
    currentCefrLevel: "B1",
    weeklyStudyHours: (parsed.data.studyHoursPerDay ?? 2) * 6,
    totalWeeks,
  });

  if (tasks.length > 0) {
    await db.insert(studyTasksTable).values(tasks);
  }

  res.status(201).json(
    GetStudyPlanResponse.parse({
      id: plan.id,
      targetScore: plan.targetScore,
      examDate: plan.examDate,
      totalWeeks: plan.totalWeeks,
      currentWeek: plan.currentWeek,
      focusAreas: plan.focusAreas,
      status: plan.status,
      createdAt: plan.createdAt.toISOString(),
    }),
  );
});

router.get("/study-plan/weekly", async (_req, res): Promise<void> => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - dayOfWeek);

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weeklyDays = [];
  const [activePlan] = await db
    .select()
    .from(studyPlansTable)
    .where(and(eq(studyPlansTable.userId, DEFAULT_USER_ID), eq(studyPlansTable.status, "active")));

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];

    const tasks = activePlan
      ? await db.select().from(studyTasksTable).where(and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
          eq(studyTasksTable.planId, activePlan.id),
        ))
      : await db.select().from(studyTasksTable).where(and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
        ));

    const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);

    weeklyDays.push({
      dayOfWeek: i,
      dayName: dayNames[i],
      tasks: tasks.map((t) => ({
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
        dayType: t.dayType ?? "reading_writing",
        speakingQuestion: t.speakingQuestion ?? null,
        speakingTimerSeconds: t.speakingTimerSeconds ?? null,
        aiAssessment: t.aiAssessment ?? null,
      })),
      totalMinutes,
    });
  }

  res.json(GetWeeklyScheduleResponse.parse(weeklyDays));
});

router.get("/study-plan/calendar", async (_req, res): Promise<void> => {
  const [plan] = await db
    .select()
    .from(studyPlansTable)
    .where(and(eq(studyPlansTable.userId, DEFAULT_USER_ID), eq(studyPlansTable.status, "active")));

  const [goal] = await db
    .select()
    .from(userGoalsTable)
    .where(eq(userGoalsTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(userGoalsTable.createdAt))
    .limit(1);

  const examDate = plan?.examDate ?? goal?.examDate ?? null;
  const today = new Date();
  const daysUntilExam = examDate
    ? Math.max(0, Math.ceil((new Date(examDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  const days = [];
  for (let offset = 0; offset < 14; offset++) {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    const dateStr = date.toISOString().split("T")[0];
    const dow = date.getDay();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const shortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let dayType: string;
    if (dow === 6) dayType = "review";
    else if (dow === 0 || dow === 2 || dow === 4) dayType = "reading_writing";
    else dayType = "listening_speaking";

    const activePlanId = plan?.id ?? null;
    const tasksQuery = activePlanId
      ? db.select().from(studyTasksTable).where(and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
          eq(studyTasksTable.planId, activePlanId),
        ))
      : db.select().from(studyTasksTable).where(and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
        ));
    const tasks = await tasksQuery;

    const completedCount = tasks.filter((t) => t.status === "completed").length;
    const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
    const isExamDay = examDate === dateStr;

    days.push({
      date: dateStr,
      dayName: dayNames[dow],
      shortName: shortNames[dow],
      dayOfWeek: dow,
      dayType: isExamDay ? "exam" : dayType,
      isToday: offset === 0,
      isExamDay,
      taskCount: tasks.length,
      completedCount,
      totalMinutes,
      progress: tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0,
    });
  }

  const todayDow = today.getDay();
  let nextDayType: string;
  const tomorrowDow = (todayDow + 1) % 7;
  if (tomorrowDow === 6) nextDayType = "review";
  else if (tomorrowDow === 0 || tomorrowDow === 2 || tomorrowDow === 4) nextDayType = "reading_writing";
  else nextDayType = "listening_speaking";

  res.json({
    days,
    examDate,
    daysUntilExam,
    nextDayType,
    currentPlan: plan
      ? { id: plan.id, targetScore: plan.targetScore, totalWeeks: plan.totalWeeks, currentWeek: plan.currentWeek }
      : null,
    currentGoal: goal
      ? { targetBandScore: goal.targetBandScore, currentCefrLevel: goal.currentCefrLevel, examDate: goal.examDate }
      : null,
  });
});

export default router;
