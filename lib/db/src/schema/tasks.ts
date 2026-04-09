import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studyTasksTable = pgTable("study_tasks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  planId: integer("plan_id"),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skill: text("skill").notNull(),
  taskType: text("task_type").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  xpReward: integer("xp_reward").notNull().default(25),
  status: text("status").notNull().default("pending"),
  scheduledDate: text("scheduled_date").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  dayType: text("day_type").default("reading_writing"),
  speakingQuestion: text("speaking_question"),
  speakingTimerSeconds: integer("speaking_timer_seconds"),
  aiAssessment: text("ai_assessment"),
});

export const insertStudyTaskSchema = createInsertSchema(studyTasksTable).omit({ id: true });
export type InsertStudyTask = z.infer<typeof insertStudyTaskSchema>;
export type StudyTask = typeof studyTasksTable.$inferSelect;
