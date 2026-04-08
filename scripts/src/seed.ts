import { db, usersTable, badgesTable } from "@workspace/db";

async function seed() {
  const [existingUser] = await db.select().from(usersTable).limit(1);
  if (!existingUser) {
    await db.insert(usersTable).values({
      name: "IELTS Student",
      targetScore: 7.0,
      examDate: "2026-07-15",
      studyHoursPerDay: 2,
      currentLevel: null,
      totalXp: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
    });
    console.log("Created default user");
  }

  const [existingBadge] = await db.select().from(badgesTable).limit(1);
  if (!existingBadge) {
    await db.insert(badgesTable).values([
      { name: "First Steps", description: "Complete your first study task", icon: "footprints", category: "milestone", targetValue: 1 },
      { name: "Getting Started", description: "Complete 5 study tasks", icon: "rocket", category: "milestone", targetValue: 5 },
      { name: "Dedicated Learner", description: "Complete 25 study tasks", icon: "book-open", category: "milestone", targetValue: 25 },
      { name: "Task Master", description: "Complete 50 study tasks", icon: "trophy", category: "milestone", targetValue: 50 },
      { name: "Century Club", description: "Complete 100 study tasks", icon: "crown", category: "milestone", targetValue: 100 },
      { name: "On Fire", description: "Maintain a 3-day streak", icon: "flame", category: "streak", targetValue: 3 },
      { name: "Week Warrior", description: "Maintain a 7-day streak", icon: "zap", category: "streak", targetValue: 7 },
      { name: "Streak Master", description: "Maintain a 14-day streak", icon: "star", category: "streak", targetValue: 14 },
      { name: "Unstoppable", description: "Maintain a 30-day streak", icon: "shield", category: "streak", targetValue: 30 },
      { name: "Reading Pro", description: "Complete 20 reading tasks", icon: "book", category: "skill", targetValue: 20 },
      { name: "Writing Expert", description: "Complete 20 writing tasks", icon: "pen-tool", category: "skill", targetValue: 20 },
      { name: "Listening Ace", description: "Complete 20 listening tasks", icon: "headphones", category: "skill", targetValue: 20 },
      { name: "Speaking Star", description: "Complete 20 speaking tasks", icon: "mic", category: "skill", targetValue: 20 },
      { name: "Diagnostician", description: "Complete your first diagnostic test", icon: "clipboard-check", category: "special", targetValue: 1 },
      { name: "Study Planner", description: "Create your first study plan", icon: "calendar", category: "special", targetValue: 1 },
    ]);
    console.log("Seeded badges");
  }

  console.log("Seed complete");
  process.exit(0);
}

seed().catch(console.error);
