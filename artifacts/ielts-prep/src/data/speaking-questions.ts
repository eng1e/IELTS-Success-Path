export interface SpeakingQuestion {
  id: string;
  part: 1 | 2 | 3;
  topic: string;
  question: string;
  cueCard?: CueCard;
  followUps?: string[];
  timeGuide: string;
  tips: string[];
}

export interface CueCard {
  prompt: string;
  points: string[];
}

export const speakingQuestions: SpeakingQuestion[] = [
  {
    id: "p1-1",
    part: 1,
    topic: "Hometown",
    question: "Can you describe the town or city where you grew up?",
    timeGuide: "45–60 seconds",
    tips: [
      "Use vivid descriptive language",
      "Mention location, size, and notable features",
      "Add a personal opinion or feeling about the place",
    ],
  },
  {
    id: "p1-2",
    part: 1,
    topic: "Reading Habits",
    question: "How often do you read, and what kinds of things do you enjoy reading?",
    timeGuide: "45–60 seconds",
    tips: [
      "Give specific examples of books, articles, or websites",
      "Explain your preferences and why you enjoy them",
      "Use a variety of vocabulary to avoid repetition",
    ],
  },
  {
    id: "p1-3",
    part: 1,
    topic: "Music",
    question: "What kind of music do you enjoy most? Has your taste changed over the years?",
    timeGuide: "45–60 seconds",
    tips: [
      "Talk about genres, specific artists, or memories associated with music",
      "Use comparative structures to discuss change over time",
      "Try to avoid one-word answers — elaborate naturally",
    ],
  },
  {
    id: "p1-4",
    part: 1,
    topic: "Daily Routine",
    question: "Can you describe a typical day in your life?",
    timeGuide: "45–60 seconds",
    tips: [
      "Use time expressions: 'first thing in the morning', 'by midday', 'later in the evening'",
      "Mention any regular activities you particularly enjoy or dislike",
      "Keep a natural, conversational tone",
    ],
  },
  {
    id: "p2-1",
    part: 2,
    topic: "A Person You Admire",
    question: "Describe a person you admire.",
    cueCard: {
      prompt: "You should say:",
      points: [
        "who this person is",
        "how you know or know about them",
        "what they have achieved",
        "and explain why you admire them",
      ],
    },
    timeGuide: "1–2 minutes",
    tips: [
      "Spend 1 minute planning before you speak",
      "Cover all four bullet points from the cue card",
      "Use narrative and descriptive language — paint a picture",
      "Conclude with a clear statement about why they inspire you",
    ],
  },
  {
    id: "p2-2",
    part: 2,
    topic: "A Memorable Journey",
    question: "Describe a memorable journey or trip you have taken.",
    cueCard: {
      prompt: "You should say:",
      points: [
        "where you went and when",
        "who you went with",
        "what you did during the trip",
        "and explain why it was memorable",
      ],
    },
    timeGuide: "1–2 minutes",
    tips: [
      "Use past tense consistently and accurately",
      "Include sensory details to make your answer vivid",
      "Show a range of vocabulary related to travel and experience",
      "The 'why memorable' part is key — give emotional depth",
    ],
  },
  {
    id: "p2-3",
    part: 2,
    topic: "A Skill You Want to Learn",
    question: "Describe a skill you would like to learn in the future.",
    cueCard: {
      prompt: "You should say:",
      points: [
        "what the skill is",
        "why you want to learn it",
        "how you would learn it",
        "and explain how useful it would be for you",
      ],
    },
    timeGuide: "1–2 minutes",
    tips: [
      "Use conditional and future forms: 'If I were able to… I would…'",
      "Be specific — name the skill precisely",
      "Talk about both practical and personal motivations",
      "Avoid clichés like 'it would be very useful for me'",
    ],
  },
  {
    id: "p3-1",
    part: 3,
    topic: "Education Systems",
    question:
      "Do you think it is important for students to learn subjects like arts and music alongside academic subjects? Why or why not?",
    followUps: [
      "How do educational priorities in your country compare with those in other countries?",
      "What do you think are the main purposes of education today?",
    ],
    timeGuide: "1–2 minutes",
    tips: [
      "Offer a clear opinion and then expand with reasons",
      "Use hedging language: 'It could be argued that…', 'In many respects…'",
      "Show awareness of different perspectives before giving your view",
      "Use abstract nouns: 'creativity', 'curriculum', 'standardisation'",
    ],
  },
  {
    id: "p3-2",
    part: 3,
    topic: "Technology & Society",
    question:
      "In what ways has technology changed how people communicate in professional environments?",
    followUps: [
      "Do you think remote work will become the norm in the future?",
      "What skills do you think will be most important in tomorrow's workplace?",
    ],
    timeGuide: "1–2 minutes",
    tips: [
      "Give specific examples from real workplaces or industries",
      "Discuss both positive and negative changes — avoid being one-sided",
      "Use complex sentence structures and cohesive devices",
      "Show breadth of vocabulary: 'asynchronous communication', 'digital infrastructure', 'productivity tools'",
    ],
  },
  {
    id: "p3-3",
    part: 3,
    topic: "Environment & Responsibility",
    question:
      "How much responsibility should individuals bear for environmental problems, as opposed to governments and corporations?",
    followUps: [
      "What policies do you think governments should implement to address climate change?",
      "Are young people today more environmentally conscious than previous generations?",
    ],
    timeGuide: "1–2 minutes",
    tips: [
      "This is a complex ethical question — show nuanced thinking",
      "Use language of proportion: 'primarily', 'to a lesser extent', 'equally shared'",
      "Compare individual vs. systemic responsibility thoughtfully",
      "Avoid overgeneralising — use qualifiers like 'in many cases', 'for the most part'",
    ],
  },
];
