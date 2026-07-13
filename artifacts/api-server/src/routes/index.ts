import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import workplacesRouter from "./workplaces";
import shiftsRouter from "./shifts";
import swapRequestsRouter from "./swapRequests";
import dashboardRouter from "./dashboard";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(workplacesRouter);
router.use(shiftsRouter);
router.use(swapRequestsRouter);
router.use(dashboardRouter);
router.use(notificationsRouter);

export default router;
