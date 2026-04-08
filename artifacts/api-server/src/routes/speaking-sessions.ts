import { Router } from "express";
import { db } from "@workspace/db";
import { speakingSessionsTable, insertSpeakingSessionSchema, placementResultsTable, insertPlacementResultSchema } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/api/speaking-sessions/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!userId || isNaN(userId)) {
      res.status(400).json({ error: "Invalid userId" });
      return;
    }
    const sessions = await db
      .select()
      .from(speakingSessionsTable)
      .where(eq(speakingSessionsTable.userId, userId))
      .orderBy(desc(speakingSessionsTable.createdAt))
      .limit(50);
    res.json(sessions);
  } catch (err) {
    console.error("Get speaking sessions error:", err);
    res.status(500).json({ error: "Failed to fetch sessions" });
  }
});

router.post("/api/speaking-sessions", async (req, res) => {
  try {
    const data = insertSpeakingSessionSchema.parse(req.body);
    const [session] = await db.insert(speakingSessionsTable).values(data).returning();
    res.json(session);
  } catch (err) {
    console.error("Save speaking session error:", err);
    res.status(500).json({ error: "Failed to save session" });
  }
});

router.get("/api/placement-results/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const [latest] = await db
      .select()
      .from(placementResultsTable)
      .where(eq(placementResultsTable.userId, userId))
      .orderBy(desc(placementResultsTable.createdAt))
      .limit(1);
    res.json(latest ?? null);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch placement result" });
  }
});

router.post("/api/placement-results", async (req, res) => {
  try {
    const data = insertPlacementResultSchema.parse(req.body);
    const [result] = await db.insert(placementResultsTable).values(data).returning();
    res.json(result);
  } catch (err) {
    console.error("Save placement result error:", err);
    res.status(500).json({ error: "Failed to save placement result" });
  }
});

export default router;
