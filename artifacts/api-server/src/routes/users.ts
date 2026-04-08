import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  GetUserProfileResponse,
  CreateUserProfileBody,
  CreateUserProfileResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_USER_ID = 1;

router.get("/users/profile", async (req, res): Promise<void> => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  if (!user) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json(
    GetUserProfileResponse.parse({
      id: user.id,
      name: user.name,
      targetScore: user.targetScore,
      examDate: user.examDate,
      currentLevel: user.currentLevel,
      studyHoursPerDay: user.studyHoursPerDay,
      createdAt: user.createdAt.toISOString(),
    }),
  );
});

router.post("/users/profile", async (req, res): Promise<void> => {
  const parsed = CreateUserProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, DEFAULT_USER_ID));

  let user;
  if (existing) {
    [user] = await db
      .update(usersTable)
      .set({
        name: parsed.data.name,
        targetScore: parsed.data.targetScore,
        examDate: parsed.data.examDate
          ? parsed.data.examDate.toISOString().split("T")[0]
          : null,
        studyHoursPerDay: parsed.data.studyHoursPerDay,
      })
      .where(eq(usersTable.id, DEFAULT_USER_ID))
      .returning();
  } else {
    [user] = await db
      .insert(usersTable)
      .values({
        name: parsed.data.name,
        targetScore: parsed.data.targetScore,
        examDate: parsed.data.examDate
          ? parsed.data.examDate.toISOString().split("T")[0]
          : null,
        studyHoursPerDay: parsed.data.studyHoursPerDay,
      })
      .returning();
  }

  res.json(
    CreateUserProfileResponse.parse({
      id: user.id,
      name: user.name,
      targetScore: user.targetScore,
      examDate: user.examDate,
      currentLevel: user.currentLevel,
      studyHoursPerDay: user.studyHoursPerDay,
      createdAt: user.createdAt.toISOString(),
    }),
  );
});

export default router;
