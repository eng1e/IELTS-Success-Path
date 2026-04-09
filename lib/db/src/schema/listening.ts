import { pgTable, text, serial, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const listeningSourcesTable = pgTable("listening_sources", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(),
  sourceUrl: text("source_url"),
  videoId: text("video_id"),
  title: text("title").notNull(),
  thumbnail: text("thumbnail"),
  transcript: text("transcript").notNull(),
  cefrLevel: text("cefr_level"),
  duration: text("duration"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const vocabularyItemsTable = pgTable("vocabulary_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  word: text("word").notNull(),
  definition: text("definition").notNull(),
  context: text("context"),
  sourceTitle: text("source_title"),
  difficulty: text("difficulty"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const listeningQuizResultsTable = pgTable("listening_quiz_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sourceId: integer("source_id"),
  sourceTitle: text("source_title").notNull(),
  score: integer("score").notNull(),
  maxScore: integer("max_score").notNull(),
  cefrLevel: text("cefr_level").notNull(),
  xpEarned: integer("xp_earned").notNull().default(0),
  answers: jsonb("answers").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertListeningSourceSchema = createInsertSchema(listeningSourcesTable).omit({ id: true, createdAt: true });
export type InsertListeningSource = z.infer<typeof insertListeningSourceSchema>;
export type ListeningSource = typeof listeningSourcesTable.$inferSelect;

export const insertVocabularyItemSchema = createInsertSchema(vocabularyItemsTable).omit({ id: true, createdAt: true });
export type InsertVocabularyItem = z.infer<typeof insertVocabularyItemSchema>;
export type VocabularyItem = typeof vocabularyItemsTable.$inferSelect;

export const insertListeningQuizResultSchema = createInsertSchema(listeningQuizResultsTable).omit({ id: true, createdAt: true });
export type InsertListeningQuizResult = z.infer<typeof insertListeningQuizResultSchema>;
export type ListeningQuizResult = typeof listeningQuizResultsTable.$inferSelect;
