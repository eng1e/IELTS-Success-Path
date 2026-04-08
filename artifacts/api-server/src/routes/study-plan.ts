import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, studyPlansTable, studyTasksTable } from "@workspace/db";
import {
  GetStudyPlanResponse,
  GenerateStudyPlanBody,
  GetWeeklyScheduleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

const TASK_TEMPLATES = [
  { skill: "reading", taskType: "practice", title: "Reading Comprehension Practice", description: "Practice reading passages and answering comprehension questions", durationMinutes: 30, xpReward: 30 },
  { skill: "reading", taskType: "vocabulary", title: "Academic Vocabulary Building", description: "Learn and practice academic vocabulary commonly found in IELTS reading texts", durationMinutes: 20, xpReward: 20 },
  { skill: "writing", taskType: "practice", title: "Task 1 Writing Practice", description: "Practice describing graphs, charts, and diagrams in academic style", durationMinutes: 40, xpReward: 40 },
  { skill: "writing", taskType: "grammar", title: "Grammar for Writing", description: "Practice complex sentence structures and grammar patterns for IELTS writing", durationMinutes: 25, xpReward: 25 },
  { skill: "writing", taskType: "practice", title: "Task 2 Essay Practice", description: "Write a full essay responding to an IELTS-style prompt", durationMinutes: 45, xpReward: 50 },
  { skill: "listening", taskType: "practice", title: "Listening Section Practice", description: "Practice listening to conversations and lectures with comprehension questions", durationMinutes: 30, xpReward: 30 },
  { skill: "listening", taskType: "vocabulary", title: "Listening for Detail", description: "Practice identifying specific information in audio recordings", durationMinutes: 20, xpReward: 20 },
  { skill: "speaking", taskType: "practice", title: "Speaking Part 1 Practice", description: "Practice answering common Part 1 questions about familiar topics", durationMinutes: 15, xpReward: 20 },
  { skill: "speaking", taskType: "practice", title: "Speaking Part 2 Cue Card", description: "Practice giving a 2-minute talk on a given topic", durationMinutes: 20, xpReward: 25 },
  { skill: "speaking", taskType: "vocabulary", title: "Fluency & Coherence Drill", description: "Practice using linking words and discourse markers in spoken English", durationMinutes: 15, xpReward: 20 },
  { skill: "reading", taskType: "mock_test", title: "Reading Mock Test", description: "Complete a full IELTS reading section under timed conditions", durationMinutes: 60, xpReward: 75 },
  { skill: "listening", taskType: "mock_test", title: "Listening Mock Test", description: "Complete a full IELTS listening section under timed conditions", durationMinutes: 40, xpReward: 60 },
  { skill: "writing", taskType: "review", title: "Review Previous Writing", description: "Review and improve your previous writing responses", durationMinutes: 30, xpReward: 25 },
  { skill: "speaking", taskType: "review", title: "Speaking Part 3 Discussion", description: "Practice discussing abstract topics and giving opinions", durationMinutes: 20, xpReward: 25 },
];

router.get("/study-plan", async (_req, res): Promise<void> => {
  const [plan] = await db
    .select()
    .from(studyPlansTable)
    .where(
      and(
        eq(studyPlansTable.userId, DEFAULT_USER_ID),
        eq(studyPlansTable.status, "active"),
      ),
    );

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
    .where(
      and(
        eq(studyPlansTable.userId, DEFAULT_USER_ID),
        eq(studyPlansTable.status, "active"),
      ),
    );

  let totalWeeks = 8;
  if (parsed.data.examDate) {
    const examDate = parsed.data.examDate instanceof Date ? parsed.data.examDate : new Date(parsed.data.examDate as string);
    const now = new Date();
    const diffDays = Math.ceil(
      (examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    totalWeeks = Math.max(1, Math.ceil(diffDays / 7));
  }

  const focusSkills =
    parsed.data.focusSkills && parsed.data.focusSkills.length > 0
      ? parsed.data.focusSkills
      : ["reading", "writing", "listening", "speaking"];

  const [plan] = await db
    .insert(studyPlansTable)
    .values({
      userId: DEFAULT_USER_ID,
      targetScore: parsed.data.targetScore,
      examDate: parsed.data.examDate
        ? (parsed.data.examDate instanceof Date
            ? parsed.data.examDate.toISOString().split("T")[0]
            : String(parsed.data.examDate))
        : null,
      totalWeeks,
      focusAreas: focusSkills,
      status: "active",
    })
    .returning();

  const today = new Date();
  const tasks = [];
  for (let week = 0; week < Math.min(totalWeeks, 4); week++) {
    for (let day = 0; day < 7; day++) {
      const date = new Date(today);
      date.setDate(date.getDate() + week * 7 + day);
      const dateStr = date.toISOString().split("T")[0];

      const dayTemplates = TASK_TEMPLATES.filter((t) =>
        focusSkills.includes(t.skill),
      );

      const numTasks = Math.min(
        Math.ceil(parsed.data.studyHoursPerDay * 2),
        4,
      );
      for (let i = 0; i < numTasks; i++) {
        const template = dayTemplates[(week * 7 + day + i) % dayTemplates.length];
        tasks.push({
          userId: DEFAULT_USER_ID,
          planId: plan.id,
          title: template.title,
          description: template.description,
          skill: template.skill,
          taskType: template.taskType,
          durationMinutes: template.durationMinutes,
          xpReward: template.xpReward,
          status: "pending",
          scheduledDate: dateStr,
        });
      }
    }
  }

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

  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  const weeklyDays = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];

    const tasks = await db
      .select()
      .from(studyTasksTable)
      .where(
        and(
          eq(studyTasksTable.userId, DEFAULT_USER_ID),
          eq(studyTasksTable.scheduledDate, dateStr),
        ),
      );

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
      })),
      totalMinutes,
    });
  }

  res.json(GetWeeklyScheduleResponse.parse(weeklyDays));
});

export default router;
