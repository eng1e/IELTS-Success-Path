import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  diagnosticTestsTable,
  diagnosticQuestionsTable,
  diagnosticResultsTable,
  usersTable,
} from "@workspace/db";
import {
  GetDiagnosticTestParams,
  GetDiagnosticTestResponse,
  GetDiagnosticQuestionsParams,
  GetDiagnosticQuestionsResponse,
  SubmitDiagnosticTestParams,
  SubmitDiagnosticTestBody,
  SubmitDiagnosticTestResponse,
  GetDiagnosticHistoryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const DEFAULT_USER_ID = 1;

const SAMPLE_QUESTIONS = [
  {
    skill: "reading",
    questionType: "multiple_choice",
    questionText:
      "Read the passage and choose the best answer: The Industrial Revolution marked a major turning point in history. Which statement best summarizes its impact?",
    passage:
      "The Industrial Revolution, which took place from the 18th to 19th centuries, was a period during which predominantly agrarian, rural societies in Europe and America became industrial and urban. Prior to the Industrial Revolution, which began in Britain in the late 1700s, manufacturing was often done in people's homes, using hand tools or basic machines.",
    options: [
      "It only affected Britain",
      "It transformed societies from agrarian to industrial",
      "It had no lasting impact",
      "It decreased urbanization",
    ],
    correctAnswer: "It transformed societies from agrarian to industrial",
  },
  {
    skill: "reading",
    questionType: "true_false",
    questionText:
      "Based on the passage: 'Climate change is the most pressing challenge of our generation.' - The author believes climate change can be easily solved.",
    passage:
      "Climate change is the most pressing challenge of our generation. Rising temperatures, melting ice caps, and extreme weather events are just some of the consequences we face. Scientists warn that without immediate action, the effects could be irreversible within decades.",
    options: ["True", "False", "Not Given"],
    correctAnswer: "False",
  },
  {
    skill: "reading",
    questionType: "fill_blank",
    questionText:
      "Complete the sentence based on the passage: The Great Barrier Reef is located off the coast of ___.",
    passage:
      "The Great Barrier Reef, located off the coast of Queensland, Australia, is the world's largest coral reef system. It stretches over 2,300 kilometers and is home to thousands of species of marine life.",
    options: [
      "Queensland, Australia",
      "New Zealand",
      "Indonesia",
      "Papua New Guinea",
    ],
    correctAnswer: "Queensland, Australia",
  },
  {
    skill: "writing",
    questionType: "essay_evaluation",
    questionText:
      "Evaluate this sentence for grammar and coherence: 'The benefits of regular exercise includes improved cardiovascular health, better mental wellbeing, and increased energy levels.'",
    passage: null,
    options: [
      "The sentence is correct",
      "Subject-verb agreement error: 'includes' should be 'include'",
      "Missing comma",
      "Wrong word order",
    ],
    correctAnswer:
      "Subject-verb agreement error: 'includes' should be 'include'",
  },
  {
    skill: "writing",
    questionType: "sentence_completion",
    questionText:
      "Choose the most appropriate linking word: 'Many students find online learning convenient; ___, it lacks the social interaction of traditional classrooms.'",
    passage: null,
    options: ["however", "therefore", "moreover", "consequently"],
    correctAnswer: "however",
  },
  {
    skill: "writing",
    questionType: "error_correction",
    questionText:
      "Identify the error in this paragraph: 'Technology has transformed education significantly. Students can now access vast amounts of information online. This have made learning more accessible than ever before.'",
    passage: null,
    options: [
      "'have' should be 'has'",
      "'can' should be 'could'",
      "'more' should be 'most'",
      "No error",
    ],
    correctAnswer: "'have' should be 'has'",
  },
  {
    skill: "listening",
    questionType: "comprehension",
    questionText:
      "In a lecture about renewable energy, the speaker mentions that solar power capacity has doubled in the last five years. What does this suggest about the future of solar energy?",
    passage:
      "[Audio Transcript] 'Solar power has seen remarkable growth. In fact, global solar capacity has doubled in just the last five years, outpacing all initial projections. Experts predict this trend will accelerate as technology improves and costs continue to fall.'",
    options: [
      "Solar energy will likely decline",
      "Growth will continue and accelerate",
      "Solar energy has reached its peak",
      "Other energy sources are more important",
    ],
    correctAnswer: "Growth will continue and accelerate",
  },
  {
    skill: "listening",
    questionType: "detail_matching",
    questionText:
      "According to the conversation, what is the main reason the student wants to change their course?",
    passage:
      "[Audio Transcript] Student: 'I've been thinking about switching from Business to Environmental Science.' Advisor: 'What's motivating this change?' Student: 'I realized I'm much more passionate about sustainability and want a career that directly addresses climate issues.'",
    options: [
      "The course is too difficult",
      "Passion for sustainability and climate action",
      "Better job prospects",
      "Peer pressure",
    ],
    correctAnswer: "Passion for sustainability and climate action",
  },
  {
    skill: "listening",
    questionType: "note_completion",
    questionText:
      "Complete the note: The presenter states that the new library will open in ___ and will feature a digital media center.",
    passage:
      "[Audio Transcript] 'I'm pleased to announce that our new university library will open in September 2025. The facility will feature a state-of-the-art digital media center, collaborative study spaces, and a rare books collection.'",
    options: [
      "September 2025",
      "January 2025",
      "March 2026",
      "December 2024",
    ],
    correctAnswer: "September 2025",
  },
  {
    skill: "speaking",
    questionType: "vocabulary",
    questionText:
      "Which word best completes this speaking prompt response? 'I believe that education is ___ important for personal development.'",
    passage: null,
    options: ["fundamentally", "absolute", "very much", "too"],
    correctAnswer: "fundamentally",
  },
  {
    skill: "speaking",
    questionType: "pronunciation_awareness",
    questionText:
      "Which of these words has the stress on the SECOND syllable?",
    passage: null,
    options: ["develop", "interesting", "beautiful", "comfortable"],
    correctAnswer: "develop",
  },
  {
    skill: "speaking",
    questionType: "coherence",
    questionText:
      "Which response best answers the question 'What are the advantages of living in a big city?'",
    passage: null,
    options: [
      "Cities are big places with many people.",
      "There are numerous advantages, including better career opportunities, access to cultural events, and a wider range of educational institutions.",
      "I like cities because they are nice.",
      "Big cities have buildings and roads.",
    ],
    correctAnswer:
      "There are numerous advantages, including better career opportunities, access to cultural events, and a wider range of educational institutions.",
  },
];

router.post("/diagnostic/start", async (req, res): Promise<void> => {
  const [test] = await db
    .insert(diagnosticTestsTable)
    .values({ userId: DEFAULT_USER_ID, status: "in_progress" })
    .returning();

  const questions = SAMPLE_QUESTIONS.map((q, index) => ({
    testId: test.id,
    skill: q.skill,
    questionType: q.questionType,
    questionText: q.questionText,
    passage: q.passage,
    options: q.options,
    correctAnswer: q.correctAnswer,
    order: index + 1,
  }));

  await db.insert(diagnosticQuestionsTable).values(questions);

  res.status(201).json(
    GetDiagnosticTestResponse.parse({
      id: test.id,
      status: test.status,
      createdAt: test.createdAt.toISOString(),
    }),
  );
});

router.get("/diagnostic/history", async (_req, res): Promise<void> => {
  const results = await db
    .select()
    .from(diagnosticResultsTable)
    .where(eq(diagnosticResultsTable.userId, DEFAULT_USER_ID))
    .orderBy(desc(diagnosticResultsTable.completedAt));

  res.json(
    GetDiagnosticHistoryResponse.parse(
      results.map((r) => ({
        id: r.id,
        testId: r.testId,
        overallScore: r.overallScore,
        readingScore: r.readingScore,
        writingScore: r.writingScore,
        listeningScore: r.listeningScore,
        speakingScore: r.speakingScore,
        level: r.level,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        completedAt: r.completedAt.toISOString(),
      })),
    ),
  );
});

router.get("/diagnostic/:testId", async (req, res): Promise<void> => {
  const params = GetDiagnosticTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [test] = await db
    .select()
    .from(diagnosticTestsTable)
    .where(eq(diagnosticTestsTable.id, params.data.testId));

  if (!test) {
    res.status(404).json({ error: "Test not found" });
    return;
  }

  res.json(
    GetDiagnosticTestResponse.parse({
      id: test.id,
      status: test.status,
      createdAt: test.createdAt.toISOString(),
    }),
  );
});

router.get(
  "/diagnostic/:testId/questions",
  async (req, res): Promise<void> => {
    const params = GetDiagnosticQuestionsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const questions = await db
      .select()
      .from(diagnosticQuestionsTable)
      .where(eq(diagnosticQuestionsTable.testId, params.data.testId))
      .orderBy(diagnosticQuestionsTable.order);

    res.json(
      GetDiagnosticQuestionsResponse.parse(
        questions.map((q) => ({
          id: q.id,
          skill: q.skill,
          questionType: q.questionType,
          questionText: q.questionText,
          passage: q.passage,
          options: q.options,
          correctAnswer: q.correctAnswer,
          order: q.order,
        })),
      ),
    );
  },
);

router.post("/diagnostic/:testId/submit", async (req, res): Promise<void> => {
  const params = SubmitDiagnosticTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SubmitDiagnosticTestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const questions = await db
    .select()
    .from(diagnosticQuestionsTable)
    .where(eq(diagnosticQuestionsTable.testId, params.data.testId));

  const skillScores: Record<string, { correct: number; total: number }> = {
    reading: { correct: 0, total: 0 },
    writing: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    speaking: { correct: 0, total: 0 },
  };

  for (const q of questions) {
    const answer = parsed.data.answers.find((a) => a.questionId === q.id);
    if (skillScores[q.skill]) {
      skillScores[q.skill].total++;
      if (answer && answer.answer === q.correctAnswer) {
        skillScores[q.skill].correct++;
      }
    }
  }

  const toIeltsScore = (correct: number, total: number): number => {
    if (total === 0) return 5.0;
    const ratio = correct / total;
    return Math.round((ratio * 4 + 5) * 2) / 2;
  };

  const readingScore = toIeltsScore(
    skillScores.reading.correct,
    skillScores.reading.total,
  );
  const writingScore = toIeltsScore(
    skillScores.writing.correct,
    skillScores.writing.total,
  );
  const listeningScore = toIeltsScore(
    skillScores.listening.correct,
    skillScores.listening.total,
  );
  const speakingScore = toIeltsScore(
    skillScores.speaking.correct,
    skillScores.speaking.total,
  );
  const overallScore =
    Math.round(
      ((readingScore + writingScore + listeningScore + speakingScore) / 4) * 2,
    ) / 2;

  let level: string;
  if (overallScore >= 7.5) level = "advanced";
  else if (overallScore >= 6.5) level = "upper-intermediate";
  else if (overallScore >= 5.5) level = "intermediate";
  else level = "beginner";

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const scores = { reading: readingScore, writing: writingScore, listening: listeningScore, speaking: speakingScore };
  for (const [skill, score] of Object.entries(scores)) {
    if (score >= 7.0) strengths.push(skill);
    else if (score <= 5.5) weaknesses.push(skill);
  }
  if (strengths.length === 0) strengths.push("general comprehension");
  if (weaknesses.length === 0) weaknesses.push("none identified");

  await db
    .update(diagnosticTestsTable)
    .set({ status: "completed" })
    .where(eq(diagnosticTestsTable.id, params.data.testId));

  await db
    .update(usersTable)
    .set({ currentLevel: level })
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  const [result] = await db
    .insert(diagnosticResultsTable)
    .values({
      testId: params.data.testId,
      userId: DEFAULT_USER_ID,
      overallScore,
      readingScore,
      writingScore,
      listeningScore,
      speakingScore,
      level,
      strengths,
      weaknesses,
    })
    .returning();

  res.json(
    SubmitDiagnosticTestResponse.parse({
      id: result.id,
      testId: result.testId,
      overallScore: result.overallScore,
      readingScore: result.readingScore,
      writingScore: result.writingScore,
      listeningScore: result.listeningScore,
      speakingScore: result.speakingScore,
      level: result.level,
      strengths: result.strengths,
      weaknesses: result.weaknesses,
      completedAt: result.completedAt.toISOString(),
    }),
  );
});

export default router;
