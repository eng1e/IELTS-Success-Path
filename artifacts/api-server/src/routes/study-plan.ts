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

const READING_TEMPLATES = [
  { skill: "reading", taskType: "practice", title: "Reading Comprehension Practice", description: "Practice reading passages and answering comprehension questions", durationMinutes: 30, xpReward: 30 },
  { skill: "reading", taskType: "vocabulary", title: "Academic Vocabulary Building", description: "Learn and practice academic vocabulary commonly found in IELTS reading texts", durationMinutes: 20, xpReward: 20 },
  { skill: "reading", taskType: "mock_test", title: "True/False/Not Given Practice", description: "Master the T/F/NG question type with targeted passage practice", durationMinutes: 25, xpReward: 25 },
  { skill: "reading", taskType: "practice", title: "Skimming & Scanning Drill", description: "Practice locating information rapidly across academic texts", durationMinutes: 20, xpReward: 20 },
];

const WRITING_TEMPLATES = [
  { skill: "writing", taskType: "practice", title: "Task 1 Writing Practice", description: "Practice describing graphs, charts, and diagrams in academic style", durationMinutes: 40, xpReward: 40 },
  { skill: "writing", taskType: "grammar", title: "Grammar for Academic Writing", description: "Practice complex sentence structures and grammar patterns for IELTS writing", durationMinutes: 25, xpReward: 25 },
  { skill: "writing", taskType: "practice", title: "Task 2 Essay Practice", description: "Write a full essay responding to an IELTS-style prompt", durationMinutes: 45, xpReward: 50 },
  { skill: "writing", taskType: "review", title: "Coherence & Cohesion Workshop", description: "Practice linking ideas and structuring paragraphs effectively", durationMinutes: 30, xpReward: 25 },
];

const LISTENING_TEMPLATES = [
  { skill: "listening", taskType: "practice", title: "Listening Section 1 — Conversation", description: "Practice listening to a social conversation and completing a form", durationMinutes: 20, xpReward: 20 },
  { skill: "listening", taskType: "practice", title: "Listening Section 3 — Academic Discussion", description: "Practice listening to a discussion between students and a tutor", durationMinutes: 25, xpReward: 25 },
  { skill: "listening", taskType: "vocabulary", title: "Listening for Detail", description: "Practice identifying specific information and numbers in audio recordings", durationMinutes: 20, xpReward: 20 },
  { skill: "listening", taskType: "mock_test", title: "Listening Mock Test", description: "Complete a full IELTS listening section under timed conditions", durationMinutes: 40, xpReward: 60 },
];

const SPEAKING_QUESTIONS = [
  { question: "Describe a place you have visited that made a strong impression on you. What made it special, and would you recommend it to others?", timerSeconds: 120 },
  { question: "Talk about a skill you have learned in the past year. How did you learn it and why is it useful to you?", timerSeconds: 120 },
  { question: "Describe a book, film, or TV show that had a significant impact on you. What was it about and how did it affect your thinking?", timerSeconds: 120 },
  { question: "Talk about a time when you had to work as part of a team. What was your role and what challenges did you face?", timerSeconds: 90 },
  { question: "Describe a person who has been an important influence in your life. What qualities do they have and why do you admire them?", timerSeconds: 120 },
  { question: "Talk about a goal you are working towards. What steps are you taking to achieve it and what obstacles have you encountered?", timerSeconds: 90 },
  { question: "Describe a tradition or cultural event that is important in your country. How is it celebrated and what does it mean to people?", timerSeconds: 120 },
  { question: "Summarize what you just listened to. What was the main topic, and what were two key points the speaker made?", timerSeconds: 90 },
  { question: "Do you think technology has made communication better or worse? Give specific reasons and examples to support your view.", timerSeconds: 90 },
  { question: "Describe a challenge facing your city or country today. What causes it and what could be done to solve it?", timerSeconds: 120 },
];

const SPEAKING_TEMPLATES = SPEAKING_QUESTIONS.map((q, i) => ({
  skill: "speaking",
  taskType: "practice",
  title: i % 2 === 0 ? "Speaking Part 2 — Cue Card Challenge" : "Speaking Part 3 — Discussion",
  description: "Record a timed spoken response and receive instant AI feedback with CEFR level assessment",
  durationMinutes: 15,
  xpReward: 30,
  speakingQuestion: q.question,
  speakingTimerSeconds: q.timerSeconds,
}));

const REVIEW_TEMPLATES = [
  { skill: "reading", taskType: "review", title: "Review Reading Strategies", description: "Revisit and reinforce key reading techniques from this week", durationMinutes: 20, xpReward: 20 },
  { skill: "writing", taskType: "review", title: "Review Previous Writing", description: "Revisit and improve your previous writing responses", durationMinutes: 20, xpReward: 20 },
  { skill: "listening", taskType: "review", title: "Review Listening Notes", description: "Revisit key vocabulary and patterns from this week's listening practice", durationMinutes: 15, xpReward: 15 },
  { skill: "speaking", taskType: "review", title: "Fluency & Coherence Review", description: "Practice linking words and smooth delivery using feedback from this week", durationMinutes: 15, xpReward: 15 },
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
  let speakingQIdx = 0;

  for (let week = 0; week < Math.min(totalWeeks, 4); week++) {
    for (let day = 0; day < 7; day++) {
      const date = new Date(today);
      date.setDate(date.getDate() + week * 7 + day);
      const dateStr = date.toISOString().split("T")[0];
      const absoluteDay = week * 7 + day;
      const dayOfWeek = date.getDay();

      if (dayOfWeek === 0) {
        for (const tmpl of REVIEW_TEMPLATES) {
          if (!focusSkills.includes(tmpl.skill)) continue;
          tasks.push({
            userId: DEFAULT_USER_ID,
            planId: plan.id,
            title: tmpl.title,
            description: tmpl.description,
            skill: tmpl.skill,
            taskType: tmpl.taskType,
            durationMinutes: tmpl.durationMinutes,
            xpReward: tmpl.xpReward,
            status: "pending",
            scheduledDate: dateStr,
            dayType: "review",
            speakingQuestion: null,
            speakingTimerSeconds: null,
          });
        }
      } else if (absoluteDay % 2 === 0) {
        const readingCount = Math.ceil(parsed.data.studyHoursPerDay);
        for (let i = 0; i < Math.min(readingCount, 2); i++) {
          if (!focusSkills.includes("reading")) break;
          const tmpl = READING_TEMPLATES[(absoluteDay + i) % READING_TEMPLATES.length];
          tasks.push({
            userId: DEFAULT_USER_ID,
            planId: plan.id,
            title: tmpl.title,
            description: tmpl.description,
            skill: tmpl.skill,
            taskType: tmpl.taskType,
            durationMinutes: tmpl.durationMinutes,
            xpReward: tmpl.xpReward,
            status: "pending",
            scheduledDate: dateStr,
            dayType: "reading_writing",
            speakingQuestion: null,
            speakingTimerSeconds: null,
          });
        }
        if (focusSkills.includes("writing")) {
          const wTmpl = WRITING_TEMPLATES[(absoluteDay) % WRITING_TEMPLATES.length];
          tasks.push({
            userId: DEFAULT_USER_ID,
            planId: plan.id,
            title: wTmpl.title,
            description: wTmpl.description,
            skill: wTmpl.skill,
            taskType: wTmpl.taskType,
            durationMinutes: wTmpl.durationMinutes,
            xpReward: wTmpl.xpReward,
            status: "pending",
            scheduledDate: dateStr,
            dayType: "reading_writing",
            speakingQuestion: null,
            speakingTimerSeconds: null,
          });
        }
      } else {
        if (focusSkills.includes("listening")) {
          const lTmpl = LISTENING_TEMPLATES[(absoluteDay) % LISTENING_TEMPLATES.length];
          tasks.push({
            userId: DEFAULT_USER_ID,
            planId: plan.id,
            title: lTmpl.title,
            description: lTmpl.description,
            skill: lTmpl.skill,
            taskType: lTmpl.taskType,
            durationMinutes: lTmpl.durationMinutes,
            xpReward: lTmpl.xpReward,
            status: "pending",
            scheduledDate: dateStr,
            dayType: "listening_speaking",
            speakingQuestion: null,
            speakingTimerSeconds: null,
          });
        }
        if (focusSkills.includes("speaking")) {
          const sTmpl = SPEAKING_TEMPLATES[speakingQIdx % SPEAKING_TEMPLATES.length];
          speakingQIdx++;
          tasks.push({
            userId: DEFAULT_USER_ID,
            planId: plan.id,
            title: sTmpl.title,
            description: sTmpl.description,
            skill: sTmpl.skill,
            taskType: sTmpl.taskType,
            durationMinutes: sTmpl.durationMinutes,
            xpReward: sTmpl.xpReward,
            status: "pending",
            scheduledDate: dateStr,
            dayType: "listening_speaking",
            speakingQuestion: sTmpl.speakingQuestion,
            speakingTimerSeconds: sTmpl.speakingTimerSeconds,
          });
        }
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

export default router;
