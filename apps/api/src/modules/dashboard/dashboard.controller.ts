import type { NextFunction, Response } from "express";
import type { ApiSuccessResponse, DashboardStats } from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { dashboardService } from "./dashboard.service.js";

export async function getDashboardStatsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.authUser?.uid) {
      throw new AppError({
        message: "Authentication required.",
        statusCode: 401,
        code: "AUTH_REQUIRED",
      });
    }

    const stats = await dashboardService.getUserStats(req.authUser.uid);

    const payload: ApiSuccessResponse<DashboardStats> = {
      success: true,
      message: "Dashboard statistics retrieved",
      data: stats,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
