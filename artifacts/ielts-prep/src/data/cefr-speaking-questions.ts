export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface CefrSpeakingQuestion {
  id: string;
  part: 1 | 2 | 3;
  level: CefrLevel;
  topic: string;
  question: string;
  timeLimit: number;
  tips: string[];
  cuecardPoints?: string[];
  followUp?: string;
}

export interface PlacementQuestion {
  id: string;
  questionLevel: CefrLevel;
  instruction: string;
  question: string;
  example?: string;
}

export const cefrLevelInfo: Record<CefrLevel, { label: string; color: string; bg: string; description: string; bandRange: string }> = {
  A1: { label: "A1 Beginner", color: "text-slate-700", bg: "bg-slate-100", description: "Basic words and simple phrases", bandRange: "1.0 – 2.5" },
  A2: { label: "A2 Elementary", color: "text-blue-700", bg: "bg-blue-100", description: "Simple sentences on familiar topics", bandRange: "2.5 – 3.5" },
  B1: { label: "B1 Intermediate", color: "text-green-700", bg: "bg-green-100", description: "Clear language on everyday topics", bandRange: "4.0 – 5.0" },
  B2: { label: "B2 Upper-Intermediate", color: "text-amber-700", bg: "bg-amber-100", description: "Complex topics with some fluency", bandRange: "5.5 – 6.5" },
  C1: { label: "C1 Advanced", color: "text-orange-700", bg: "bg-orange-100", description: "Flexible, effective language use", bandRange: "7.0 – 8.0" },
  C2: { label: "C2 Proficient", color: "text-red-700", bg: "bg-red-100", description: "Near-native precision and nuance", bandRange: "8.5 – 9.0" },
};

export const placementQuestions: PlacementQuestion[] = [
  {
    id: "p1",
    questionLevel: "A2",
    instruction: "Answer in 2-3 sentences.",
    question: "What do you like to do in your free time? Tell me about one hobby.",
    example: "Example: 'I like reading books. I read every evening before bed.'",
  },
  {
    id: "p2",
    questionLevel: "B1",
    instruction: "Answer in 4-5 sentences.",
    question: "Describe a place you have visited. Where was it, what did you do there, and did you enjoy it?",
  },
  {
    id: "p3",
    questionLevel: "B2",
    instruction: "Give your opinion with reasons. Write 5-6 sentences.",
    question: "Do you think social media has made communication better or worse? Give specific reasons for your view.",
  },
  {
    id: "p4",
    questionLevel: "C1",
    instruction: "Discuss both sides and give your conclusion. Write 6-8 sentences.",
    question: "To what extent do you agree that technology is undermining human social connections? Analyse the issue critically.",
  },
  {
    id: "p5",
    questionLevel: "C2",
    instruction: "Write a sophisticated, well-argued response of 7-9 sentences.",
    question: "Examine the complex relationship between economic growth and environmental sustainability. Is it possible to achieve both simultaneously?",
  },
];

export const cefrSpeakingQuestions: CefrSpeakingQuestion[] = [
  // ── A1 Part 1 ──
  {
    id: "a1-p1-1",
    part: 1, level: "A1",
    topic: "Personal Information",
    question: "What is your name and where are you from?",
    timeLimit: 60,
    tips: ["Use simple sentences", "Speak clearly and slowly", "It's okay to use basic words"],
  },
  {
    id: "a1-p1-2",
    part: 1, level: "A1",
    topic: "Family",
    question: "Tell me about your family. Do you have brothers or sisters?",
    timeLimit: 60,
    tips: ["Name your family members", "Use 'I have', 'My … is'", "Keep it simple"],
  },
  // ── A1 Part 2 ──
  {
    id: "a1-p2-1",
    part: 2, level: "A1",
    topic: "Your Home",
    question: "Describe your home. Talk about your favourite room.",
    timeLimit: 90,
    tips: ["Say what colour or size things are", "Name the rooms you have"],
    cuecardPoints: ["Where your home is", "How many rooms", "Your favourite room", "Why you like it"],
  },
  // ── A1 Part 3 ──
  {
    id: "a1-p3-1",
    part: 3, level: "A1",
    topic: "Food",
    question: "Do you think it is important for families to eat dinner together? Why?",
    timeLimit: 90,
    tips: ["Say 'I think… because'", "Give one or two simple reasons"],
  },
  // ── A2 Part 1 ──
  {
    id: "a2-p1-1",
    part: 1, level: "A2",
    topic: "Daily Routine",
    question: "What time do you usually wake up and what do you do in the morning?",
    timeLimit: 60,
    tips: ["Use time words: first, then, after that", "Describe 3-4 morning activities"],
  },
  {
    id: "a2-p1-2",
    part: 1, level: "A2",
    topic: "Hobbies",
    question: "What do you enjoy doing in your free time? How often do you do it?",
    timeLimit: 60,
    tips: ["Name your hobby and explain it briefly", "Use frequency words: always, often, sometimes"],
  },
  // ── A2 Part 2 ──
  {
    id: "a2-p2-1",
    part: 2, level: "A2",
    topic: "A Special Day",
    question: "Describe a special day you remember. Talk about what happened and why it was special.",
    timeLimit: 120,
    tips: ["Say when it was", "Describe what happened step by step", "Explain why it was important to you"],
    cuecardPoints: ["When was the special day", "What happened", "Who was there", "Why it was special"],
  },
  // ── A2 Part 3 ──
  {
    id: "a2-p3-1",
    part: 3, level: "A2",
    topic: "Sports & Health",
    question: "Why do you think it is important for children to do sports at school?",
    timeLimit: 90,
    tips: ["Give 2-3 reasons", "Use 'because' and 'also'", "Try to give an example"],
  },
  // ── B1 Part 1 ──
  {
    id: "b1-p1-1",
    part: 1, level: "B1",
    topic: "Work & Study",
    question: "Are you currently working or studying? Tell me about what you do.",
    timeLimit: 60,
    tips: ["Give your field/subject", "Mention what you enjoy or find challenging", "Use past and present tenses"],
  },
  {
    id: "b1-p1-2",
    part: 1, level: "B1",
    topic: "Travel",
    question: "Do you enjoy travelling? What kind of places do you like to visit?",
    timeLimit: 60,
    tips: ["Give your preference and a reason", "Mention a specific place if possible", "Use comparative language"],
  },
  // ── B1 Part 2 ──
  {
    id: "b1-p2-1",
    part: 2, level: "B1",
    topic: "A Person You Admire",
    question: "Describe a person you admire. You should say who they are, why you admire them, and how they have influenced you.",
    timeLimit: 120,
    tips: ["Organise your answer clearly", "Use descriptive language", "Explain the impact they had on you"],
    cuecardPoints: ["Who the person is", "What they do or did", "Why you admire them", "How they have influenced you"],
    followUp: "Do you think it is important for young people to have role models?",
  },
  // ── B1 Part 3 ──
  {
    id: "b1-p3-1",
    part: 3, level: "B1",
    topic: "Education",
    question: "Some people believe that university education should be free for everyone. What is your view?",
    timeLimit: 120,
    tips: ["Present both sides briefly", "State and defend your own opinion", "Use discourse markers: however, nevertheless"],
  },
  // ── B2 Part 1 ──
  {
    id: "b2-p1-1",
    part: 1, level: "B2",
    topic: "Technology",
    question: "How important is technology in your daily life? Has this changed in recent years?",
    timeLimit: 90,
    tips: ["Compare past and present", "Give specific examples", "Use hedging: it seems, arguably"],
  },
  {
    id: "b2-p1-2",
    part: 1, level: "B2",
    topic: "Environment",
    question: "How concerned are you personally about environmental issues? What do you do to help?",
    timeLimit: 90,
    tips: ["Be honest and specific", "Use present perfect for habits", "Add a personal anecdote"],
  },
  // ── B2 Part 2 ──
  {
    id: "b2-p2-1",
    part: 2, level: "B2",
    topic: "A Memorable Journey",
    question: "Describe a journey that was particularly memorable for you. Talk about where you went, what you experienced, and why it stands out.",
    timeLimit: 120,
    tips: ["Use vivid descriptive language", "Structure: context → experience → reflection", "End with what you learned"],
    cuecardPoints: ["Where and when the journey took place", "How you travelled", "What was particularly memorable", "Why the journey stands out in your memory"],
    followUp: "Do you think travel broadens the mind? Why or why not?",
  },
  // ── B2 Part 3 ──
  {
    id: "b2-p3-1",
    part: 3, level: "B2",
    topic: "Globalisation",
    question: "To what extent do you think globalisation has been beneficial for developing countries? What are the drawbacks?",
    timeLimit: 120,
    tips: ["Analyse multiple perspectives", "Use concession structures: while / although", "Support arguments with examples"],
  },
  // ── C1 Part 1 ──
  {
    id: "c1-p1-1",
    part: 1, level: "C1",
    topic: "Work-Life Balance",
    question: "Many professionals today struggle to maintain a healthy work-life balance. Is this an issue for you or people you know?",
    timeLimit: 90,
    tips: ["Blend personal and analytical response", "Use sophisticated vocabulary", "Acknowledge complexity"],
  },
  {
    id: "c1-p1-2",
    part: 1, level: "C1",
    topic: "Culture & Identity",
    question: "How important do you think it is to preserve cultural traditions in an increasingly globalised world?",
    timeLimit: 90,
    tips: ["Explore nuance", "Use hedging language", "Reference global trends"],
  },
  // ── C1 Part 2 ──
  {
    id: "c1-p2-1",
    part: 2, level: "C1",
    topic: "A Challenging Experience",
    question: "Describe a challenging experience that taught you something valuable about yourself. Discuss what happened, how you responded, and what you learned.",
    timeLimit: 120,
    tips: ["Use sophisticated narrative", "Reflect critically on your growth", "Use a range of tenses and conditionals"],
    cuecardPoints: ["What the challenge was", "The circumstances that made it difficult", "How you dealt with it", "What you ultimately learnt about yourself"],
    followUp: "Do you believe adversity is necessary for personal development?",
  },
  // ── C1 Part 3 ──
  {
    id: "c1-p3-1",
    part: 3, level: "C1",
    topic: "Artificial Intelligence",
    question: "Some argue that artificial intelligence poses an existential threat to humanity, while others see it as humanity's greatest opportunity. Critically evaluate both perspectives.",
    timeLimit: 120,
    tips: ["Construct a nuanced argument", "Synthesise multiple viewpoints", "Use advanced discourse markers: notwithstanding, conversely"],
  },
  // ── C2 Part 1 ──
  {
    id: "c2-p1-1",
    part: 1, level: "C2",
    topic: "Ethics & Society",
    question: "To what degree do you believe individuals have a moral obligation to engage in political activism? How do you personally reconcile civic duty with personal autonomy?",
    timeLimit: 90,
    tips: ["Demonstrate near-native fluency", "Use idiomatic and precise vocabulary", "Explore philosophical dimensions"],
  },
  // ── C2 Part 2 ──
  {
    id: "c2-p2-1",
    part: 2, level: "C2",
    topic: "Innovation & Progress",
    question: "Describe a scientific or technological innovation you believe has had the most profound transformative impact on human civilisation. Justify your selection with nuanced reasoning.",
    timeLimit: 120,
    tips: ["Demonstrate breadth of knowledge", "Use precise academic vocabulary", "Construct sophisticated arguments with counterarguments"],
    cuecardPoints: ["Which innovation you have chosen", "The historical context of its emergence", "Its immediate and long-term societal impact", "Why you rate it above other transformative innovations"],
    followUp: "Is it possible to evaluate technological progress without considering its ethical implications?",
  },
  // ── C2 Part 3 ──
  {
    id: "c2-p3-1",
    part: 3, level: "C2",
    topic: "Philosophy of Knowledge",
    question: "In an era of 'post-truth' and information overload, how do you think societies can best preserve epistemic standards and cultivate critical thinking? Analyse the systemic challenges involved.",
    timeLimit: 120,
    tips: ["Demonstrate mastery of abstract concepts", "Use sophisticated rhetorical structures", "Show awareness of competing ideological frameworks"],
  },
];

export const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function getQuestionsByLevel(level: CefrLevel, part: 1 | 2 | 3): CefrSpeakingQuestion[] {
  return cefrSpeakingQuestions.filter((q) => q.level === level && q.part === part);
}

export function bandToCefr(band: number): CefrLevel {
  if (band < 2.5) return "A1";
  if (band < 4.0) return "A2";
  if (band < 5.5) return "B1";
  if (band < 7.0) return "B2";
  if (band < 8.5) return "C1";
  return "C2";
}
