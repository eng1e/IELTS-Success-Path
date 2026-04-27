import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import authRouter from "./auth";
import diagnosticRouter from "./diagnostic";
import studyPlanRouter from "./study-plan";
import tasksRouter from "./tasks";
import gamificationRouter from "./gamification";
import dashboardRouter from "./dashboard";
import aiRouter from "./ai";
import speakingSessionsRouter from "./speaking-sessions";
import listeningLabRouter from "./listening-lab";
import goalsRouter from "./goals";
import vocabularyRouter from "./vocabulary";

const router: IRouter = Router();

router.use(authRouter);
router.use(goalsRouter);
router.use(healthRouter);
router.use(usersRouter);
router.use(diagnosticRouter);
router.use(studyPlanRouter);
router.use(tasksRouter);
router.use(gamificationRouter);
router.use(dashboardRouter);
router.use(aiRouter);
router.use(speakingSessionsRouter);
router.use(listeningLabRouter);
router.use(vocabularyRouter);

export default router;
