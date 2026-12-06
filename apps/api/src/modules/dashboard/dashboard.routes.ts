import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getDashboardStatsHandler } from "./dashboard.controller.js";

export const dashboardRouter = Router();

dashboardRouter.get("/stats", requireAuth, getDashboardStatsHandler);
