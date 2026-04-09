import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userGoalsTable = pgTable("user_goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  examDate: text("exam_date").notNull(),
  targetBandScore: real("target_band_score").notNull(),
  currentCefrLevel: text("current_cefr_level").notNull().default("B1"),
  weeklyStudyHours: real("weekly_study_hours").notNull().default(10),
  studyPlanId: integer("study_plan_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserGoalSchema = createInsertSchema(userGoalsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserGoal = z.infer<typeof insertUserGoalSchema>;
export type UserGoal = typeof userGoalsTable.$inferSelect;
