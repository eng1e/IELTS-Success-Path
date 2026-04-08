export interface ReadingPassage {
  id: string;
  title: string;
  source: string;
  topic: string;
  level: "B2" | "C1" | "C2";
  wordCount: number;
  text: string;
  questions: ReadingQuestion[];
}

export interface ReadingQuestion {
  id: string;
  type: "multiple-choice" | "true-false-ng" | "heading-match";
  question: string;
  options?: string[];
  answer: string;
}

export const readingPassages: ReadingPassage[] = [
  {
    id: "rp-1",
    title: "The Decline of Handwriting",
    source: "Based on IELTS Academic Reading style",
    topic: "Education & Technology",
    level: "C1",
    wordCount: 380,
    text: `In an era dominated by digital communication, the art of handwriting is facing unprecedented challenges. Across schools in Europe, North America, and Australia, educators are reporting that an increasing number of students are struggling to form legible letters — a skill that was considered fundamental just two decades ago.

The shift toward keyboards and touchscreens has accelerated since the widespread adoption of tablets in primary education. In Finland, a country long admired for its innovative approach to schooling, cursive handwriting was removed from the national curriculum in 2016, replaced by typing skills. Defenders of this decision argue that in a world where virtually all professional communication is digital, teaching children to write efficiently on a keyboard is a more practical use of classroom time.

However, researchers in cognitive science are raising significant concerns. Studies conducted at Princeton University and UCLA suggest that students who take notes by hand demonstrate a deeper understanding of complex material than those who type. The reason, researchers argue, is that typing encourages verbatim transcription — students simply repeat what they hear — whereas handwriting forces the brain to summarise and reinterpret information, strengthening neural pathways associated with learning and memory retention.

Furthermore, occupational therapists have noted a correlation between the decline of fine motor skill practice — of which handwriting is a key component — and increased difficulties in tasks requiring hand-eye coordination. Children who spend less time writing by hand may develop weaker grip strength and reduced dexterity, which can affect performance across a range of activities.

Proponents of digital tools counter that word-processing software offers advantages of its own: spell-checkers, grammar assistants, and the ability to edit text freely enable students to produce more refined written work. They also point out that students with dyslexia or motor impairments often benefit greatly from typing, for whom keyboards represent an equalising technology.

The debate remains unresolved. Most educational experts advocate a balanced approach — preserving handwriting instruction while integrating digital literacy — though the precise balance varies widely between education systems worldwide.`,
    questions: [
      {
        id: "q1",
        type: "true-false-ng",
        question: "Finland replaced cursive writing with typing skills in its school curriculum.",
        answer: "TRUE",
      },
      {
        id: "q2",
        type: "true-false-ng",
        question: "Research shows that students who type notes remember information better than those who write by hand.",
        answer: "FALSE",
      },
      {
        id: "q3",
        type: "multiple-choice",
        question: "According to the passage, why does handwriting improve learning?",
        options: [
          "It takes more time than typing",
          "It encourages summarising and reinterpreting information",
          "It strengthens hand-eye coordination",
          "It allows students to avoid digital distractions",
        ],
        answer: "It encourages summarising and reinterpreting information",
      },
      {
        id: "q4",
        type: "true-false-ng",
        question: "All educational experts agree that handwriting should be removed from school curricula.",
        answer: "NOT GIVEN",
      },
    ],
  },
  {
    id: "rp-2",
    title: "Coral Reef Restoration: Race Against Time",
    source: "Based on IELTS Academic Reading style",
    topic: "Environment & Science",
    level: "C1",
    wordCount: 360,
    text: `Coral reefs, often described as the rainforests of the ocean, support approximately 25% of all marine species despite covering less than 1% of the ocean floor. Yet these extraordinary ecosystems are disappearing at an alarming rate. According to the Global Coral Reef Monitoring Network, approximately 50% of the world's coral reefs have been lost since the 1950s, with projections suggesting that up to 90% could disappear by 2050 if current warming trends continue.

The primary cause of coral decline is ocean warming driven by climate change. When water temperatures rise by as little as 1°C above seasonal maximum levels for extended periods, corals expel the symbiotic algae — known as zooxanthellae — living within their tissues. Without these algae, which provide corals with up to 90% of their energy through photosynthesis, the coral turns white and may eventually die. This process, known as bleaching, has intensified in frequency and severity over recent decades.

Scientists and conservationists are responding with increasingly bold restoration techniques. Coral gardening — the practice of cultivating coral fragments on underwater nurseries and then transplanting them to degraded reefs — has been implemented across the Caribbean, Australia, and the Pacific Islands. In some areas, gardening projects have successfully restored several hectares of reef within just a few years.

More experimental approaches are also gaining traction. Researchers in Australia are working on heat-tolerant coral strains, selectively breeding corals that showed resistance to previous bleaching events. In Florida, scientists are experimenting with probiotics — beneficial bacteria introduced to reef systems to boost coral immunity. Meanwhile, engineers have proposed deploying floating shade structures to temporarily cool targeted reef sections during peak temperature events.

Critics caution that such interventions, while valuable, address symptoms rather than causes. Without substantial global reductions in greenhouse gas emissions, they argue, even the most sophisticated restoration efforts will be akin to mopping up a flood without turning off the tap. The scientific consensus is clear: local restoration must be paired with urgent international action on climate change if coral reefs are to survive the coming century.`,
    questions: [
      {
        id: "q1",
        type: "multiple-choice",
        question: "According to the passage, what percentage of the world's coral reefs could be lost by 2050?",
        options: ["25%", "50%", "75%", "90%"],
        answer: "90%",
      },
      {
        id: "q2",
        type: "true-false-ng",
        question: "Coral bleaching occurs when water temperature rises by at least 5°C above normal.",
        answer: "FALSE",
      },
      {
        id: "q3",
        type: "true-false-ng",
        question: "Coral gardening has been successfully used to restore reef areas in several regions.",
        answer: "TRUE",
      },
      {
        id: "q4",
        type: "multiple-choice",
        question: "What is the main criticism of current reef restoration efforts?",
        options: [
          "They are too expensive to implement globally",
          "They address symptoms rather than the root cause",
          "Scientists lack sufficient knowledge to be effective",
          "Governments refuse to fund restoration projects",
        ],
        answer: "They address symptoms rather than the root cause",
      },
    ],
  },
  {
    id: "rp-3",
    title: "The Four-Day Working Week",
    source: "Based on IELTS General Training Reading style",
    topic: "Work & Society",
    level: "B2",
    wordCount: 320,
    text: `The concept of a four-day working week has moved from fringe idea to serious policy debate in many countries. Pilot programmes in Iceland, Japan, the United Kingdom, and New Zealand have attracted global attention, with results that have challenged long-held assumptions about productivity, employee wellbeing, and organisational efficiency.

Iceland conducted one of the largest trials between 2015 and 2019, involving over 2,500 workers across various public sector organisations. Participants moved from a 40-hour to a 35–36 hour week with no reduction in pay. Researchers found that productivity either maintained or improved in the vast majority of workplaces. Employee stress levels declined significantly, and workers reported greater satisfaction in both their professional and personal lives. Following the trial's success, the majority of Iceland's workforce has since moved to shorter working arrangements.

Microsoft Japan reported a 40% increase in productivity after trialling a four-day week in 2019. The company noted that shorter work periods encouraged employees to use their time more efficiently, reducing unnecessary meetings and streamlining decision-making processes. Similarly, Perpetual Guardian, a New Zealand financial services firm, found that employees returned from the extra day off more focused and motivated.

Not everyone is convinced. Critics argue that many jobs — in healthcare, retail, and emergency services, for instance — cannot simply reduce hours without significant additional hiring costs. Small businesses with tight margins may lack the flexibility that larger organisations enjoy. There are also concerns about whether productivity gains are sustainable over the long term, or whether they reflect a novelty effect that fades once shorter weeks become routine.

Despite these reservations, momentum appears to be building. Several national governments are actively exploring legislation that would make the four-day week a legal standard, and an increasing number of companies are adopting the model voluntarily, viewing it as a powerful tool for attracting and retaining talented employees in a competitive labour market.`,
    questions: [
      {
        id: "q1",
        type: "multiple-choice",
        question: "How many workers were included in Iceland's four-day week trial?",
        options: ["Over 1,000", "Over 2,500", "Approximately 5,000", "Around 10,000"],
        answer: "Over 2,500",
      },
      {
        id: "q2",
        type: "true-false-ng",
        question: "All workplaces in Iceland's trial showed improved productivity.",
        answer: "FALSE",
      },
      {
        id: "q3",
        type: "true-false-ng",
        question: "Microsoft Japan's productivity increased by 40% during its four-day week trial.",
        answer: "TRUE",
      },
      {
        id: "q4",
        type: "multiple-choice",
        question: "Which sector is specifically mentioned as facing challenges with a four-day week?",
        options: ["Finance", "Technology", "Healthcare", "Education"],
        answer: "Healthcare",
      },
    ],
  },
];
