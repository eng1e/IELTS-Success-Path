import { pgTable, text, serial, timestamp, integer, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const vocabularyWordsTable = pgTable("vocabulary_words", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  word: text("word").notNull(),
  meaning: text("meaning").notNull(),
  wordType: text("word_type").notNull().default("unknown"),
  cefrLevel: text("cefr_level").notNull().default("B1"),
  synonyms: jsonb("synonyms").notNull().default("[]"),
  exampleSentences: jsonb("example_sentences").notNull().default("[]"),
  status: text("status").notNull().default("new"),
  easeFactor: real("ease_factor").notNull().default(2.5),
  interval: integer("interval").notNull().default(1),
  nextReview: timestamp("next_review", { withTimezone: true }).defaultNow(),
  reviewCount: integer("review_count").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertVocabularyWordSchema = createInsertSchema(vocabularyWordsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertVocabularyWord = z.infer<typeof insertVocabularyWordSchema>;
export type VocabularyWord = typeof vocabularyWordsTable.$inferSelect;
