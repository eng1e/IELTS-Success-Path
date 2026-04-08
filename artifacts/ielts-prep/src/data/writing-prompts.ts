export interface WritingPrompt {
  id: string;
  taskType: "task1" | "task2";
  title: string;
  topic: string;
  prompt: string;
  tips: string[];
  minWords: number;
  timeLimit: number;
}

export const writingPrompts: WritingPrompt[] = [
  {
    id: "t1-1",
    taskType: "task1",
    title: "Internet Usage by Age Group",
    topic: "Technology & Society",
    prompt:
      "The bar chart below shows the percentage of people in different age groups who use the internet daily in four countries (USA, UK, Japan, and Brazil) in 2022. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
    tips: [
      "Begin with an overview statement about the most striking trend",
      "Group data by age bracket or by country — choose the most logical structure",
      "Use precise language: 'approximately', 'roughly', 'just under/over'",
      "Never state your personal opinion in Task 1",
    ],
    minWords: 150,
    timeLimit: 20,
  },
  {
    id: "t1-2",
    taskType: "task1",
    title: "Coffee Production Process",
    topic: "Manufacturing & Industry",
    prompt:
      "The diagram below illustrates the stages involved in the production of coffee, from harvesting the cherries to packaging the final product. Summarise the information by selecting and reporting the main features. Write at least 150 words.",
    tips: [
      "Describe the process in logical sequence — use passive voice",
      "Use process vocabulary: 'subsequently', 'following this', 'once… has been'",
      "Cover all main stages without excessive detail on minor steps",
      "A brief overview at the beginning is essential",
    ],
    minWords: 150,
    timeLimit: 20,
  },
  {
    id: "t1-3",
    taskType: "task1",
    title: "Renewable Energy Trends",
    topic: "Environment & Energy",
    prompt:
      "The line graph below shows the percentage of electricity generated from renewable sources (solar, wind, and hydropower) in Germany between 2005 and 2022. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
    tips: [
      "Identify the overall trend first (e.g., general increase/decrease)",
      "Compare the three energy types at key years",
      "Use change vocabulary: 'rose sharply', 'fluctuated', 'plateaued at'",
      "Mention any notable crossover points or peaks",
    ],
    minWords: 150,
    timeLimit: 20,
  },
  {
    id: "t2-1",
    taskType: "task2",
    title: "Technology and Human Connection",
    topic: "Technology & Society",
    prompt:
      "Some people believe that the widespread use of smartphones and social media has made people more isolated and less able to communicate effectively in person. Others argue that digital technology has brought people closer together and improved communication. Discuss both views and give your own opinion. Write at least 250 words.",
    tips: [
      "Structure: Introduction → Body 1 (View A) → Body 2 (View B) → Body 3 (Your opinion) → Conclusion",
      "Each body paragraph needs a topic sentence, explanation, example, and link",
      "Avoid a list of points — develop each argument in depth",
      "Your opinion must be clear and consistent throughout",
    ],
    minWords: 250,
    timeLimit: 40,
  },
  {
    id: "t2-2",
    taskType: "task2",
    title: "International Tourism",
    topic: "Travel & Culture",
    prompt:
      "International tourism has increased dramatically in recent decades. While many people consider this to be beneficial for both host countries and visitors, others argue that mass tourism causes significant environmental and cultural damage. To what extent do you agree or disagree that the benefits of international tourism outweigh its disadvantages? Write at least 250 words.",
    tips: [
      "Take a clear stance — partial agreement is acceptable but be explicit",
      "Balance economic benefits against environmental/cultural costs",
      "Use specific examples (overcrowding in Venice, coral reef damage, etc.)",
      "A concession paragraph shows sophisticated argumentation",
    ],
    minWords: 250,
    timeLimit: 40,
  },
  {
    id: "t2-3",
    taskType: "task2",
    title: "Government Spending on the Arts",
    topic: "Culture & Government",
    prompt:
      "In many countries, governments provide funding for art galleries, museums, and cultural programmes. Some people argue that this public money would be better spent on education and healthcare. To what extent do you agree or disagree? Write at least 250 words.",
    tips: [
      "Consider multiple dimensions: economic, social, educational, and wellbeing",
      "Acknowledge the counterargument even if you disagree with it",
      "Avoid vague statements — support claims with reasoning or examples",
      "Conclude by restating your view without introducing new ideas",
    ],
    minWords: 250,
    timeLimit: 40,
  },
];
