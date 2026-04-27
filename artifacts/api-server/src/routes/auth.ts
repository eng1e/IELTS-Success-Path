import { Router, type IRouter } from "express";
import { eq, or } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, username } = req.body as { email?: string; username?: string };

  if (!email || !username) {
    res.status(400).json({ error: "Email and username are required" });
    return;
  }

  const emailLower = email.trim().toLowerCase();
  const usernameTrimmed = username.trim();

  if (!emailLower.includes("@")) {
    res.status(400).json({ error: "Please enter a valid email address" });
    return;
  }

  const [existingByEmail] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, emailLower));

  if (existingByEmail) {
    if (existingByEmail.username && existingByEmail.username !== usernameTrimmed) {
      res.status(401).json({ error: "Incorrect username for this email" });
      return;
    }
    const [updated] = await db
      .update(usersTable)
      .set({ username: usernameTrimmed, email: emailLower })
      .where(eq(usersTable.id, existingByEmail.id))
      .returning();

    res.json({
      id: updated.id,
      name: updated.name,
      email: updated.email,
      username: updated.username,
      targetScore: updated.targetScore,
      currentLevel: updated.currentLevel,
      isNew: false,
    });
    return;
  }

  const [existingByUsername] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, usernameTrimmed));

  if (existingByUsername) {
    res.status(409).json({ error: "This username is already taken. Please choose another." });
    return;
  }

  const [created] = await db
    .insert(usersTable)
    .values({
      name: usernameTrimmed,
      email: emailLower,
      username: usernameTrimmed,
    })
    .returning();

  res.status(201).json({
    id: created.id,
    name: created.name,
    email: created.email,
    username: created.username,
    targetScore: created.targetScore,
    currentLevel: created.currentLevel,
    isNew: true,
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = req.headers["x-user-id"];
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, parseInt(String(userId), 10)));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    targetScore: user.targetScore,
    currentLevel: user.currentLevel,
  });
});

export default router;
