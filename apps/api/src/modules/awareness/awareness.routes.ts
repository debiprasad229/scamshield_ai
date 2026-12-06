import { Router } from "express";
import { awarenessGuideQuerySchema } from "@scamshield/shared";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import {
  getAwarenessGuideBySlugHandler,
  listAwarenessGuidesHandler,
} from "./awareness.controller.js";

const { getModuleStatus } = createModuleScaffold("awareness");

export const awarenessRouter = Router();

awarenessRouter.get("/status", getModuleStatus);
awarenessRouter.get(
  "/guides",
  validateRequest({ query: awarenessGuideQuerySchema }),
  listAwarenessGuidesHandler,
);
awarenessRouter.get("/guides/:slug", getAwarenessGuideBySlugHandler);
