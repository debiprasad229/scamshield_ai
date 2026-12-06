import { Router, type NextFunction, type Request, type Response } from "express";
import {
  API_MODULES,
  type ApiModuleKey,
  type ApiSuccessResponse,
  type ModuleStatusData,
} from "@scamshield/shared";
import { AppError } from "../../utils/app-error.js";
import type { RequestWithId } from "../../middleware/request-logger.js";

/**
 * Shared Phase 1 module router factory so all 9 backend modules share consistent
 * status inspection and unimplemented-endpoint behavior without duplicated code.
 */
export function createModuleScaffold(moduleKey: ApiModuleKey) {
  const descriptor = API_MODULES.find((item) => item.key === moduleKey);
  if (!descriptor) {
    throw new Error(`Unknown API module key: ${moduleKey}`);
  }

  const getModuleStatus = (req: RequestWithId, res: Response): void => {
    const payload: ApiSuccessResponse<ModuleStatusData> = {
      success: true,
      message: `${descriptor.name} module is scaffolded for Phase ${descriptor.targetPhase}`,
      data: {
        module: descriptor.key,
        name: descriptor.name,
        routePrefix: descriptor.routePrefix,
        status: "scaffolded",
        targetPhase: descriptor.targetPhase,
        description: descriptor.description,
      },
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  };

  const notImplementedHandler = (_req: Request, _res: Response, next: NextFunction): void => {
    next(
      new AppError({
        message: `${descriptor.name} endpoints are not implemented in Phase 1 (scheduled for Phase ${descriptor.targetPhase}).`,
        statusCode: 501,
        code: "MODULE_NOT_IMPLEMENTED",
      }),
    );
  };

  const createRouter = (): Router => {
    const router = Router();
    router.get("/status", getModuleStatus);
    router.all("*", notImplementedHandler);
    return router;
  };

  return {
    descriptor,
    getModuleStatus,
    notImplementedHandler,
    createRouter,
  };
}
