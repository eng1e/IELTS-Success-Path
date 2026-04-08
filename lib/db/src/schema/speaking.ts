import { pgTable, text, serial, timestamp, integer, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const speakingSessionsTable = pgTable("speaking_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  part: integer("part").notNull(),
  cefrLevel: text("cefr_level").notNull().default("B1"),
  question: text("question").notNull(),
  topic: text("topic").notNull(),
  transcript: text("transcript").notNull(),
  bandScore: real("band_score").notNull(),
  currentLevel: text("current_level").notNull(),
  fluencyFeedback: text("fluency_feedback").notNull(),
  vocabularyFeedback: text("vocabulary_feedback").notNull(),
  grammarFeedback: text("grammar_feedback").notNull(),
  pronunciationFeedback: text("pronunciation_feedback").notNull(),
  overallComment: text("overall_comment").notNull(),
  vocabularyBooster: jsonb("vocabulary_booster").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const placementResultsTable = pgTable("placement_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  cefrLevel: text("cefr_level").notNull(),
  bandScore: real("band_score").notNull(),
  answers: jsonb("answers").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSpeakingSessionSchema = createInsertSchema(speakingSessionsTable).omit({ id: true, createdAt: true });
export type InsertSpeakingSession = z.infer<typeof insertSpeakingSessionSchema>;
export type SpeakingSession = typeof speakingSessionsTable.$inferSelect;

export const insertPlacementResultSchema = createInsertSchema(placementResultsTable).omit({ id: true, createdAt: true });
export type InsertPlacementResult = z.infer<typeof insertPlacementResultSchema>;
export type PlacementResult = typeof placementResultsTable.$inferSelect;
