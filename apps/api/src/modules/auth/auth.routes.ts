import { Router, type NextFunction, type Response } from "express";
import type { ApiSuccessResponse, UserProfile } from "@scamshield/shared";
import { requireAuth, type AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { usersService } from "../users/users.service.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("auth");

export const authRouter = Router();

authRouter.get("/status", getModuleStatus);

authRouter.get(
  "/session",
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
      const payload: ApiSuccessResponse<{
        uid: string;
        email: string;
        profile: UserProfile | null;
      }> = {
        success: true,
        message: "Authenticated session verified",
        data: {
          uid: req.authUser.uid,
          email: req.authUser.email,
          profile,
        },
        ...(req.requestId ? { requestId: req.requestId } : {}),
      };

      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  },
);

authRouter.all("*", notImplementedHandler);
