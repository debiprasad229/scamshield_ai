import { Router, type NextFunction, type Response } from "express";
import type { ApiSuccessResponse, UserProfile } from "@scamshield/shared";
import { requireAuth, type AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { usersService } from "./users.service.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("users");

export const usersRouter = Router();

usersRouter.get("/status", getModuleStatus);

usersRouter.get(
  "/me",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.authUser) {
        throw new AppError({
          message: "Authentication required.",
          statusCode: 401,
          code: "AUTH_REQUIRED",
        });
      }

      const profile = await usersService.findByFirebaseUid(req.authUser.uid);
      if (!profile) {
        throw new AppError({
          message: "User profile not found.",
          statusCode: 404,
          code: "USER_NOT_FOUND",
        });
      }

      const payload: ApiSuccessResponse<UserProfile> = {
        success: true,
        message: "User profile retrieved",
        data: profile,
        ...(req.requestId ? { requestId: req.requestId } : {}),
      };

      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  },
);

usersRouter.all("*", notImplementedHandler);
