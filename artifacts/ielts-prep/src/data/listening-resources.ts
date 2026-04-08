export interface ListeningTrack {
  id: string;
  title: string;
  source: string;
  sourceUrl: string;
  audioUrl: string | null;
  duration: string;
  topic: string;
  level: "B1" | "B2" | "C1";
  description: string;
  type: "conversation" | "lecture" | "interview" | "announcement";
  transcript?: string;
}

export interface ListeningResource {
  id: string;
  title: string;
  url: string;
  description: string;
  free: boolean;
  icon: string;
}

export const listeningTracks: ListeningTrack[] = [
  {
    id: "track-1",
    title: "The Psychology of Procrastination",
    source: "BBC 6 Minute English",
    sourceUrl: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english/ep-240104",
    audioUrl: null,
    duration: "~2 min",
    topic: "Psychology & Behaviour",
    level: "B2",
    description: "A student and academic advisor discuss why people delay important tasks and what science says about overcoming procrastination.",
    type: "conversation",
    transcript: "Interviewer: 'Welcome to today's programme. We're looking at a phenomenon that affects almost everyone — procrastination. I'm joined by Dr Sarah Mills, a behavioural psychologist. Dr Mills, why do people procrastinate?' Dr Mills: 'Thank you for having me. Procrastination is fundamentally about emotional regulation, not time management. People avoid tasks that generate anxiety, boredom, or self-doubt — not because they are lazy, but because their brain is seeking immediate relief from discomfort.' Interviewer: 'That's a fascinating perspective. So how can people address this?' Dr Mills: 'The most effective strategies involve reducing the emotional barrier to starting. Breaking a large task into very small steps, committing to just two minutes of work, or changing your environment can all shift your psychological state. The key insight is that motivation typically follows action — not the other way around. Once you begin, the task usually feels far more manageable than anticipated.'",
  },
  {
    id: "track-2",
    title: "Renewable Energy and the Climate Crisis",
    source: "BBC 6 Minute English",
    sourceUrl: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english/ep-231228",
    audioUrl: null,
    duration: "~2 min",
    topic: "Environment & Science",
    level: "C1",
    description: "An academic lecture excerpt on the transition to renewable energy and its implications for global climate targets.",
    type: "lecture",
    transcript: "Good morning, everyone. Today I want to discuss the accelerating transition to renewable energy and what it means for our climate commitments. Over the past decade, the cost of solar and wind power has fallen by roughly 90 percent, making them the cheapest sources of electricity in history. This dramatic price reduction has accelerated deployment across both developed and developing nations. However, the transition presents significant challenges. Electricity grids designed for centralised fossil fuel generation must be fundamentally restructured to accommodate distributed and intermittent renewable sources. Energy storage — particularly battery technology — remains a critical bottleneck. Furthermore, sectors such as aviation, shipping, and heavy industry remain extremely difficult to decarbonise. The scientific consensus is clear: to limit global warming to 1.5 degrees Celsius, global emissions must be halved by 2030 and reach net zero by 2050. Meeting these targets will require unprecedented cooperation between governments, industries, and citizens worldwide.",
  },
  {
    id: "track-3",
    title: "Artificial Intelligence in the Workplace",
    source: "IELTS-style Listening Practice",
    sourceUrl: "https://www.ielts.org/about-the-test/sample-test-questions",
    audioUrl: null,
    duration: "~2 min",
    topic: "Technology & Society",
    level: "C1",
    description: "A conversation between two university students discussing how AI is transforming employment and what skills will be most valued.",
    type: "conversation",
    transcript: "Student A: 'Did you attend the careers talk yesterday? The speaker was saying that artificial intelligence will eliminate around 40 percent of jobs within the next 20 years. I found it rather alarming.' Student B: 'I think that figure needs to be interpreted carefully. Historically, technological disruption has always displaced certain roles while simultaneously creating new ones. The industrial revolution removed agricultural jobs but generated entirely new categories of employment.' Student A: 'That's true, but the pace of change this time seems fundamentally different. AI can learn and adapt in ways that previous technologies couldn't.' Student B: 'Absolutely. Which is why the emphasis should be on developing skills that are genuinely difficult to automate — critical thinking, creativity, emotional intelligence, and complex problem-solving. Employers are increasingly valuing adaptability and lifelong learning over specific technical knowledge that may become obsolete.' Student A: 'So essentially, we need to prepare for careers that don't yet exist.' Student B: 'Precisely. And that requires a very different approach to education.'",
  },
  {
    id: "track-4",
    title: "Urban Green Spaces and Mental Health",
    source: "IELTS-style Listening Practice",
    sourceUrl: "https://takeielts.britishcouncil.org/take-ielts/prepare",
    audioUrl: null,
    duration: "~2 min",
    topic: "Urban Life & Health",
    level: "B2",
    description: "A radio interview with a city planner about the role of parks and green spaces in improving urban residents' wellbeing.",
    type: "interview",
    transcript: "Interviewer: 'Our guest today is Marcus Chen, a senior urban planner at the City Development Authority. Marcus, there's been considerable discussion recently about incorporating more green spaces into city design. Can you explain why this has become such a priority?' Marcus: 'Of course. Research consistently demonstrates that access to parks, gardens, and tree-lined streets has measurable benefits for mental and physical health. People living within 300 metres of a green space show significantly lower rates of depression and anxiety. There's also strong evidence linking green urban environments with reduced cardiovascular disease.' Interviewer: 'And yet many cities face competing pressures for land use. How do planners balance these demands?' Marcus: 'It requires integrated thinking. We're increasingly looking at green infrastructure not as a luxury but as essential urban infrastructure — comparable to roads or water systems. Rooftop gardens, pocket parks, and green corridors along transport routes can deliver significant benefits even in densely built environments. The key is embedding green space considerations into planning decisions from the very beginning of a development project.'",
  },
  {
    id: "track-5",
    title: "The Science of Human Memory",
    source: "IELTS-style Listening Practice",
    sourceUrl: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
    audioUrl: null,
    duration: "~2 min",
    topic: "Health & Neuroscience",
    level: "B2",
    description: "A university lecture introduction covering how human memory works and evidence-based techniques to improve retention.",
    type: "lecture",
    transcript: "Welcome to Introduction to Cognitive Psychology. This week we're exploring human memory — one of the most fundamental and complex cognitive processes. Memory is not a single system but rather a collection of distinct processes involving encoding, storage, and retrieval. When we encounter new information, our brain must first encode it — converting sensory input into a neural representation. This information then enters short-term memory, which has a very limited capacity of roughly seven items and lasts only seconds without rehearsal. Transfer to long-term memory occurs through a process called consolidation, which is significantly enhanced by sleep. Research by Ebbinghaus in the 19th century established what we now call the forgetting curve — the observation that we forget approximately half of new information within one hour without review. However, this rate of forgetting can be dramatically slowed through spaced repetition — distributing study sessions over time rather than concentrating them. This principle underlies many modern language learning applications and revision strategies used by high-performing students.",
  },
];

export const externalResources: ListeningResource[] = [
  {
    id: "cambridge-official",
    title: "Cambridge IELTS Official Practice Tests",
    url: "https://www.cambridge.org/gb/cambridgeenglish/catalog/cambridge-english-exams-ielts/cambridge-ielts-18",
    description: "Official Cambridge IELTS 18 with 4 full listening tests, answer keys, and audio files.",
    free: false,
    icon: "📘",
  },
  {
    id: "british-council",
    title: "British Council IELTS Preparation",
    url: "https://takeielts.britishcouncil.org/take-ielts/prepare",
    description: "Free sample listening tests directly from the IELTS test administrators.",
    free: true,
    icon: "🇬🇧",
  },
  {
    id: "ielts-org",
    title: "IELTS.org Practice Materials",
    url: "https://www.ielts.org/about-the-test/sample-test-questions",
    description: "Official IELTS sample listening questions with audio recordings.",
    free: true,
    icon: "🎯",
  },
  {
    id: "bbc-learning",
    title: "BBC Learning English – All Skills",
    url: "https://www.bbc.co.uk/learningenglish",
    description: "Hundreds of free listening exercises at IELTS level with transcripts and vocabulary help.",
    free: true,
    icon: "📻",
  },
];
