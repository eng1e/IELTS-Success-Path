import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studyPlansTable = pgTable("study_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  targetScore: real("target_score").notNull(),
  examDate: text("exam_date"),
  totalWeeks: integer("total_weeks").notNull(),
  currentWeek: integer("current_week").notNull().default(1),
  focusAreas: text("focus_areas").array().notNull(),
  status: text("status").notNull().default("active"),
  currentCefrLevel: text("current_cefr_level").default("B1"),
  phase: integer("phase").default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStudyPlanSchema = createInsertSchema(studyPlansTable).omit({ id: true, createdAt: true });
export type InsertStudyPlan = z.infer<typeof insertStudyPlanSchema>;
export type StudyPlan = typeof studyPlansTable.$inferSelect;
