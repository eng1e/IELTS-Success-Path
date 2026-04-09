export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type DayType = "reading_writing" | "listening_speaking" | "review";
export type Phase = 1 | 2 | 3;

const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

function cefrIndex(level: CefrLevel): number {
  return CEFR_ORDER.indexOf(level);
}

const IELTS_THEMES = [
  {
    name: "Technology & Innovation",
    reading: {
      title: "Technology in Modern Society",
      vocab: "automation, algorithm, digital infrastructure, cybersecurity, innovation",
    },
    writing: {
      prompt: "Some people believe technology has made our lives more complex. To what extent do you agree?",
      task1: "Describe the trend in smartphone usage shown in the chart",
    },
    listening: { topic: "A lecture about artificial intelligence in healthcare" },
    speaking: {
      q2: "Describe a piece of technology you use every day. What is it, how do you use it, and could you live without it?",
      q3: "Do you think artificial intelligence will eventually replace human workers in most industries? Why or why not?",
    },
  },
  {
    name: "Environment & Climate",
    reading: {
      title: "Climate Change and Global Responses",
      vocab: "carbon emissions, renewable energy, biodiversity, sustainability, ecosystem",
    },
    writing: {
      prompt: "Governments should make more effort to promote alternative energy sources. Discuss both views.",
      task1: "Describe the changes in CO2 emissions shown in the graph",
    },
    listening: { topic: "A radio discussion about plastic pollution solutions" },
    speaking: {
      q2: "Describe a time when you did something to help protect the environment. What did you do and why?",
      q3: "Do individuals or governments bear more responsibility for addressing climate change? Support your answer with reasons.",
    },
  },
  {
    name: "Education & Learning",
    reading: {
      title: "Modern Approaches to Education",
      vocab: "curriculum, pedagogy, critical thinking, assessment, distance learning",
    },
    writing: {
      prompt: "University education should be free for all students. To what extent do you agree or disagree?",
      task1: "Summarise the data on student graduation rates across different countries",
    },
    listening: { topic: "A student counselling session about choosing a university course" },
    speaking: {
      q2: "Describe a teacher or instructor who had a positive impact on your life. What made them effective?",
      q3: "Some argue that exams are the best way to assess students. Do you agree, or are there better alternatives?",
    },
  },
  {
    name: "Health & Wellbeing",
    reading: {
      title: "Public Health Challenges in the 21st Century",
      vocab: "preventative care, mental health, sedentary lifestyle, obesity, epidemic",
    },
    writing: {
      prompt: "Modern lifestyles are leading to a global health crisis. What problems does this cause and what solutions can you suggest?",
      task1: "Describe the diagram showing how the human immune system works",
    },
    listening: { topic: "A podcast about the benefits of regular exercise on mental health" },
    speaking: {
      q2: "Describe a healthy habit you have developed. How did you start it and what effect has it had on your life?",
      q3: "Should governments spend more on preventing illness rather than treating it? Discuss with reference to your country.",
    },
  },
  {
    name: "Society & Culture",
    reading: {
      title: "Cultural Identity in a Globalised World",
      vocab: "globalisation, cultural heritage, social cohesion, multiculturalism, tradition",
    },
    writing: {
      prompt: "Globalisation has led to the loss of cultural identity. To what extent do you agree?",
      task1: "Describe the bar chart showing migration rates in different regions",
    },
    listening: { topic: "A documentary excerpt about preserving endangered languages" },
    speaking: {
      q2: "Describe a cultural tradition or festival that is important to you. How is it celebrated and why does it matter?",
      q3: "Do you think younger generations are losing interest in traditional culture? What are the consequences of this?",
    },
  },
  {
    name: "Work & Economy",
    reading: {
      title: "The Future of Work in a Digital Economy",
      vocab: "remote work, gig economy, productivity, entrepreneurship, work-life balance",
    },
    writing: {
      prompt: "More people are choosing to work from home. Discuss the advantages and disadvantages of this trend.",
      task1: "Describe the pie chart showing the distribution of employment sectors",
    },
    listening: { topic: "An interview with a business expert about the changing job market" },
    speaking: {
      q2: "Describe a job or career you find interesting. What does it involve and why does it appeal to you?",
      q3: "Is job satisfaction more important than salary when choosing a career? Give reasons for your opinion.",
    },
  },
  {
    name: "Urban Life & Infrastructure",
    reading: {
      title: "Smart Cities and Urban Planning",
      vocab: "urbanisation, infrastructure, public transport, congestion, sustainability",
    },
    writing: {
      prompt: "Cities are growing rapidly. What problems does urbanisation cause and how can they be solved?",
      task1: "Describe the map showing the development of a city over 50 years",
    },
    listening: { topic: "A council meeting discussing plans to improve public transport" },
    speaking: {
      q2: "Describe a city you have visited or would like to visit. What makes it special or interesting?",
      q3: "Should governments prioritise building affordable housing or improving public spaces in cities? Justify your view.",
    },
  },
  {
    name: "Science & Research",
    reading: {
      title: "Breakthroughs in Scientific Research",
      vocab: "hypothesis, empirical evidence, peer review, methodology, innovation",
    },
    writing: {
      prompt: "Scientific research should be funded by governments rather than private companies. Discuss both views and give your opinion.",
      task1: "Describe the timeline showing key developments in space exploration",
    },
    listening: { topic: "A university lecture on the ethics of genetic engineering" },
    speaking: {
      q2: "Describe a scientific discovery or invention that has significantly changed the world. What was it and what impact has it had?",
      q3: "Do you think scientists have a responsibility to consider the ethical implications of their research? Why or why not?",
    },
  },
];

function getDayType(date: Date): DayType {
  const dow = date.getDay();
  if (dow === 6) return "review";
  if (dow === 0 || dow === 2 || dow === 4) return "reading_writing";
  return "listening_speaking";
}

function getPhase(dayOffset: number, totalDays: number): Phase {
  const pct = dayOffset / totalDays;
  if (pct < 0.33) return 1;
  if (pct < 0.66) return 2;
  return 3;
}

function getTasksPerDay(phase: Phase, dayType: DayType, weeklyStudyHours: number): number {
  const dailyHours = weeklyStudyHours / 6;
  if (dayType === "review") return Math.min(4, Math.max(1, Math.ceil(dailyHours)));
  const base = dayType === "reading_writing" ? [2, 3, 4] : [2, 2, 3];
  const byHours = Math.ceil(dailyHours * (phase === 3 ? 2 : phase === 2 ? 1.5 : 1));
  return Math.min(base[phase - 1], Math.max(1, byHours));
}

interface TaskInput {
  planId: number;
  userId: number;
  examDate: string;
  targetBandScore: number;
  currentCefrLevel: CefrLevel;
  weeklyStudyHours: number;
  totalWeeks: number;
}

interface GeneratedTask {
  userId: number;
  planId: number;
  title: string;
  description: string;
  skill: string;
  taskType: string;
  durationMinutes: number;
  xpReward: number;
  status: string;
  scheduledDate: string;
  dayType: DayType;
  speakingQuestion: string | null;
  speakingTimerSeconds: number | null;
}

export function buildSmartStudyPlan(input: TaskInput): GeneratedTask[] {
  const { planId, userId, examDate, targetBandScore, currentCefrLevel, weeklyStudyHours, totalWeeks } = input;
  const today = new Date();
  const examDay = new Date(examDate);
  const totalDays = Math.ceil((examDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const weeksToGenerate = Math.min(totalWeeks, 8);
  const cefrIdx = cefrIndex(currentCefrLevel);
  const bandGap = targetBandScore - (4 + cefrIdx * 0.5);

  const tasks: GeneratedTask[] = [];

  for (let dayOffset = 0; dayOffset < weeksToGenerate * 7; dayOffset++) {
    const date = new Date(today);
    date.setDate(today.getDate() + dayOffset);
    const dateStr = date.toISOString().split("T")[0];
    const dayType = getDayType(date);
    const phase = getPhase(dayOffset, totalDays > 0 ? totalDays : weeksToGenerate * 7);
    const numTasks = getTasksPerDay(phase, dayType, weeklyStudyHours);
    const weekIndex = Math.floor(dayOffset / 7) % IELTS_THEMES.length;
    const theme = IELTS_THEMES[weekIndex];
    const isAdvanced = cefrIdx >= 3;
    const isIntensive = phase === 3;

    if (dayType === "reading_writing") {
      const readingTasks = buildReadingTasks(phase, theme, cefrIdx, isAdvanced, isIntensive, bandGap);
      const writingTasks = buildWritingTasks(phase, theme, cefrIdx, isAdvanced, isIntensive);
      const allRW = [...readingTasks, ...writingTasks].slice(0, numTasks);
      allRW.forEach((t) =>
        tasks.push({ ...t, userId, planId, scheduledDate: dateStr, dayType, status: "pending", speakingQuestion: null, speakingTimerSeconds: null })
      );
    } else if (dayType === "listening_speaking") {
      const listeningTasks = buildListeningTasks(phase, theme, cefrIdx, isIntensive);
      const speakingTasks = buildSpeakingTasks(phase, theme, cefrIdx, isAdvanced, isIntensive);
      const allLS = [...listeningTasks, ...speakingTasks].slice(0, numTasks);
      allLS.forEach((t) => {
        const tAny = t as unknown as { speakingQuestion?: string | null; speakingTimerSeconds?: number | null };
        tasks.push({
          ...t, userId, planId, scheduledDate: dateStr, dayType, status: "pending",
          speakingQuestion: tAny.speakingQuestion ?? null,
          speakingTimerSeconds: tAny.speakingTimerSeconds ?? null,
        });
      });
    } else {
      const reviewTasks = buildReviewTasks(phase, theme, weeklyStudyHours);
      reviewTasks.slice(0, numTasks).forEach((t) => {
        const tAny = t as unknown as { speakingQuestion?: string | null; speakingTimerSeconds?: number | null };
        tasks.push({
          ...t, userId, planId, scheduledDate: dateStr, dayType, status: "pending",
          speakingQuestion: tAny.speakingQuestion ?? null,
          speakingTimerSeconds: tAny.speakingTimerSeconds ?? null,
        });
      });
    }
  }

  return tasks;
}

function dur(base: number, phase: Phase, advanced: boolean): number {
  return base + (phase - 1) * 10 + (advanced ? 10 : 0);
}

function xp(base: number, phase: Phase): number {
  return base + (phase - 1) * 15;
}

function buildReadingTasks(phase: Phase, theme: typeof IELTS_THEMES[0], cefrIdx: number, isAdvanced: boolean, isIntensive: boolean, bandGap: number) {
  const tasks = [];
  if (phase === 1) {
    tasks.push({
      title: `Reading: ${theme.name} — Vocabulary Focus`,
      description: `Study key vocabulary from the topic '${theme.name}'. Focus on: ${theme.reading.vocab}. Complete vocabulary exercises and matching activities.`,
      skill: "reading", taskType: "vocabulary",
      durationMinutes: dur(20, phase, isAdvanced),
      xpReward: xp(20, phase),
    });
    tasks.push({
      title: `Reading: ${theme.reading.title}`,
      description: `Read a passage on '${theme.name}' and answer comprehension questions. Focus on skimming and scanning for key information.`,
      skill: "reading", taskType: "practice",
      durationMinutes: dur(25, phase, isAdvanced),
      xpReward: xp(25, phase),
    });
  } else if (phase === 2) {
    tasks.push({
      title: `Reading Practice: ${theme.name} — True/False/Not Given`,
      description: `Read an academic passage on '${theme.name}' focusing on vocabulary: ${theme.reading.vocab}. Answer T/F/NG questions under timed conditions.`,
      skill: "reading", taskType: "practice",
      durationMinutes: dur(30, phase, isAdvanced),
      xpReward: xp(30, phase),
    });
    tasks.push({
      title: `Reading: ${theme.name} — Matching Headings`,
      description: `Advanced reading exercise on '${theme.reading.title}'. Practice matching headings and paragraph summaries.`,
      skill: "reading", taskType: "practice",
      durationMinutes: dur(30, phase, isAdvanced),
      xpReward: xp(30, phase),
    });
  } else {
    tasks.push({
      title: `Reading Mock Section: ${theme.name}`,
      description: `Complete a timed reading passage on '${theme.name}' with all IELTS question types. Target: ${Math.min(9, (cefrIdx * 1.2 + 3)).toFixed(0)} correct out of 13.`,
      skill: "reading", taskType: "mock_test",
      durationMinutes: dur(40, phase, isAdvanced),
      xpReward: xp(50, phase),
    });
  }
  return tasks;
}

function buildWritingTasks(phase: Phase, theme: typeof IELTS_THEMES[0], cefrIdx: number, isAdvanced: boolean, isIntensive: boolean) {
  const tasks = [];
  if (phase === 1) {
    tasks.push({
      title: `Writing Task 1: ${theme.name} — Data Description`,
      description: `Write 150 words describing a graph or chart related to '${theme.name}'. Focus on accurate vocabulary and sentence structure. Task: "${theme.writing.task1}"`,
      skill: "writing", taskType: "practice",
      durationMinutes: dur(30, phase, isAdvanced),
      xpReward: xp(30, phase),
    });
  } else if (phase === 2) {
    tasks.push({
      title: `Writing Task 2: ${theme.name} Essay`,
      description: `Write a full 250-word IELTS Task 2 essay. Prompt: "${theme.writing.prompt}". Use vocabulary from the reading session: ${theme.reading.vocab}.`,
      skill: "writing", taskType: "practice",
      durationMinutes: dur(45, phase, isAdvanced),
      xpReward: xp(45, phase),
    });
    tasks.push({
      title: `Writing: Grammar & Cohesion for '${theme.name}'`,
      description: `Review and practice complex sentence structures and cohesive devices relevant to the topic '${theme.name}'. Rewrite 3 weak sentences into academic style.`,
      skill: "writing", taskType: "grammar",
      durationMinutes: dur(20, phase, isAdvanced),
      xpReward: xp(20, phase),
    });
  } else {
    tasks.push({
      title: `Writing Mock: Full Task 1 + Task 2 (${theme.name})`,
      description: `Timed session: Task 1 (20 min): "${theme.writing.task1}". Task 2 (40 min): "${theme.writing.prompt}". Use vocabulary: ${theme.reading.vocab}.`,
      skill: "writing", taskType: "mock_test",
      durationMinutes: dur(60, phase, isAdvanced),
      xpReward: xp(75, phase),
    });
  }
  return tasks;
}

function buildListeningTasks(phase: Phase, theme: typeof IELTS_THEMES[0], cefrIdx: number, isIntensive: boolean) {
  const tasks = [];
  if (phase === 1) {
    tasks.push({
      title: `Listening: Introduction to '${theme.name}'`,
      description: `Listen to ${theme.listening.topic}. Complete a form-filling exercise and identify the main ideas. Use the Listening Lab for an AI-powered quiz.`,
      skill: "listening", taskType: "practice",
      durationMinutes: dur(20, phase, false),
      xpReward: xp(20, phase),
    });
  } else if (phase === 2) {
    tasks.push({
      title: `Listening Practice: ${theme.name} — Academic Lecture`,
      description: `Listen to ${theme.listening.topic}. Answer multiple-choice and sentence completion questions under timed conditions.`,
      skill: "listening", taskType: "practice",
      durationMinutes: dur(25, phase, false),
      xpReward: xp(25, phase),
    });
    tasks.push({
      title: `Listening: Note-Taking for '${theme.name}'`,
      description: `Practice taking structured notes while listening to ${theme.listening.topic}. Focus on capturing key numbers, names, and arguments.`,
      skill: "listening", taskType: "vocabulary",
      durationMinutes: dur(15, phase, false),
      xpReward: xp(15, phase),
    });
  } else {
    tasks.push({
      title: `Listening Mock: ${theme.name} (All Sections)`,
      description: `Complete a full IELTS listening section on '${theme.name}'. Target: at least ${Math.min(40, 20 + cefrIdx * 3)} correct answers.`,
      skill: "listening", taskType: "mock_test",
      durationMinutes: dur(40, phase, false),
      xpReward: xp(60, phase),
    });
  }
  return tasks;
}

function buildSpeakingTasks(phase: Phase, theme: typeof IELTS_THEMES[0], cefrIdx: number, isAdvanced: boolean, isIntensive: boolean) {
  const timerSeconds = phase === 1 ? 60 : phase === 2 ? 90 : 120;
  const tasks = [];
  if (phase === 1) {
    tasks.push({
      title: `Speaking Part 1: ${theme.name} — Warm-Up`,
      description: `After listening to the session on '${theme.name}', answer short personal questions about the topic. Record a spoken response for AI assessment.`,
      skill: "speaking", taskType: "practice",
      durationMinutes: dur(10, phase, isAdvanced),
      xpReward: xp(20, phase),
      speakingQuestion: `You just learned about '${theme.name}'. Tell me: is this topic relevant to your daily life? Give two or three specific examples from your own experience.`,
      speakingTimerSeconds: 60,
    });
  } else if (phase === 2) {
    tasks.push({
      title: `Speaking Part 2: ${theme.name} — Cue Card`,
      description: `Building on your listening session about '${theme.listening.topic}', give a 1-2 minute spoken response. You will receive instant AI feedback with a CEFR level rating.`,
      skill: "speaking", taskType: "practice",
      durationMinutes: dur(15, phase, isAdvanced),
      xpReward: xp(25, phase),
      speakingQuestion: theme.speaking.q2,
      speakingTimerSeconds: 90,
    });
  } else {
    tasks.push({
      title: `Speaking Part 3: ${theme.name} — Discussion`,
      description: `Advanced Part 3 discussion linked to the listening section on '${theme.name}'. Give a detailed 2-minute response. AI will evaluate fluency, vocabulary, and coherence.`,
      skill: "speaking", taskType: "practice",
      durationMinutes: dur(20, phase, isAdvanced),
      xpReward: xp(30, phase),
      speakingQuestion: theme.speaking.q3,
      speakingTimerSeconds: 120,
    });
  }
  return tasks;
}

function buildReviewTasks(phase: Phase, theme: typeof IELTS_THEMES[0], weeklyStudyHours: number) {
  const tasks = [
    {
      title: `Weekly Review: Reading — '${theme.name}'`,
      description: `Review key vocabulary and reading strategies from this week's '${theme.name}' theme. Revisit any passages you found difficult.`,
      skill: "reading", taskType: "review",
      durationMinutes: 20, xpReward: 15,
    },
    {
      title: `Weekly Review: Writing — '${theme.name}'`,
      description: `Revise and edit your Task 2 essay from this week. Apply feedback on argument structure and cohesive devices.`,
      skill: "writing", taskType: "review",
      durationMinutes: 20, xpReward: 15,
    },
    {
      title: `Weekly Review: Listening — '${theme.name}'`,
      description: `Re-listen to difficult parts of ${theme.listening.topic}. Focus on any unfamiliar vocabulary or fast speech you struggled with.`,
      skill: "listening", taskType: "review",
      durationMinutes: 15, xpReward: 10,
    },
    {
      title: `Weekly Review: Speaking Fluency — '${theme.name}'`,
      description: `Practice delivering smooth, connected answers on '${theme.name}' topics. Focus on using linking phrases and reducing hesitation pauses.`,
      skill: "speaking", taskType: "review",
      durationMinutes: 15, xpReward: 10,
      speakingQuestion: `Summarise what you learned this week about '${theme.name}'. What were the two most interesting ideas and why?`,
      speakingTimerSeconds: 60,
    },
  ];
  if (phase >= 2) {
    tasks.push({
      title: "Weekly Progress Self-Assessment",
      description: "Rate your confidence in each of the four IELTS skills this week. Identify your weakest area and set a goal for next week.",
      skill: "reading", taskType: "review",
      durationMinutes: 10, xpReward: 10,
    });
  }
  return tasks;
}
