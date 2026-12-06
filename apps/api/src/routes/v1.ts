import { Router, type Request, type Response } from "express";
import {
  API_MODULES,
  API_VERSION,
  APP_NAME,
  APP_TAGLINE,
  type ApiIndexData,
  type ApiSuccessResponse,
  type HealthCheckResponse,
} from "@scamshield/shared";
import { authRouter } from "../modules/auth/auth.routes.js";
import { awarenessRouter } from "../modules/awareness/awareness.routes.js";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes.js";
import { detectionRouter } from "../modules/detection/detection.routes.js";
import { emailsRouter } from "../modules/emails/emails.routes.js";
import { imagesRouter } from "../modules/images/images.routes.js";
import { messagesRouter } from "../modules/messages/messages.routes.js";
import { reportsRouter } from "../modules/reports/reports.routes.js";
import { scansRouter } from "../modules/scans/scans.routes.js";
import { urlsRouter } from "../modules/urls/urls.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";
import type { RequestWithId } from "../middleware/request-logger.js";

export const v1Router = Router();

v1Router.get("/health", (_req: Request, res: Response): void => {
  const payload: HealthCheckResponse = {
    success: true,
    message: "ScamShield AI API is running",
  };
  res.status(200).json(payload);
});

v1Router.get("/", (req: RequestWithId, res: Response): void => {
  const payload: ApiSuccessResponse<ApiIndexData> = {
    success: true,
    message: `${APP_NAME} ${API_VERSION} API`,
    data: {
      service: APP_NAME,
      tagline: APP_TAGLINE,
      version: API_VERSION,
      phase: 1,
      modules: API_MODULES.map((mod) => ({
        module: mod.key,
        name: mod.name,
        routePrefix: mod.routePrefix,
        status: "scaffolded",
        targetPhase: mod.targetPhase,
        description: mod.description,
      })),
    },
    ...(req.requestId ? { requestId: req.requestId } : {}),
  };

  res.status(200).json(payload);
});

v1Router.use("/auth", authRouter);
v1Router.use("/users", usersRouter);
v1Router.use("/messages", messagesRouter);
v1Router.use("/urls", urlsRouter);
v1Router.use("/emails", emailsRouter);
v1Router.use("/images", imagesRouter);
v1Router.use("/scans", scansRouter);
v1Router.use("/reports", reportsRouter);
v1Router.use("/awareness", awarenessRouter);
v1Router.use("/detection", detectionRouter);
v1Router.use("/dashboard", dashboardRouter);
