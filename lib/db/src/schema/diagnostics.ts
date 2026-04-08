import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const diagnosticTestsTable = pgTable("diagnostic_tests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  status: text("status").notNull().default("in_progress"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const diagnosticQuestionsTable = pgTable("diagnostic_questions", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").notNull(),
  skill: text("skill").notNull(),
  questionType: text("question_type").notNull(),
  questionText: text("question_text").notNull(),
  passage: text("passage"),
  options: text("options").array(),
  correctAnswer: text("correct_answer"),
  order: integer("question_order").notNull(),
});

export const diagnosticResultsTable = pgTable("diagnostic_results", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").notNull(),
  userId: integer("user_id").notNull(),
  overallScore: real("overall_score").notNull(),
  readingScore: real("reading_score").notNull(),
  writingScore: real("writing_score").notNull(),
  listeningScore: real("listening_score").notNull(),
  speakingScore: real("speaking_score").notNull(),
  level: text("level").notNull(),
  strengths: text("strengths").array().notNull(),
  weaknesses: text("weaknesses").array().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDiagnosticTestSchema = createInsertSchema(diagnosticTestsTable).omit({ id: true, createdAt: true });
export type InsertDiagnosticTest = z.infer<typeof insertDiagnosticTestSchema>;
export type DiagnosticTest = typeof diagnosticTestsTable.$inferSelect;

export const insertDiagnosticQuestionSchema = createInsertSchema(diagnosticQuestionsTable).omit({ id: true });
export type InsertDiagnosticQuestion = z.infer<typeof insertDiagnosticQuestionSchema>;
export type DiagnosticQuestion = typeof diagnosticQuestionsTable.$inferSelect;

export const insertDiagnosticResultSchema = createInsertSchema(diagnosticResultsTable).omit({ id: true, completedAt: true });
export type InsertDiagnosticResult = z.infer<typeof insertDiagnosticResultSchema>;
export type DiagnosticResult = typeof diagnosticResultsTable.$inferSelect;
