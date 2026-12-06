import type { NextFunction, Response } from "express";
import type {
  ApiSuccessResponse,
  CreateScamReportRequest,
  ScamReportListQuery,
  ScamReportListResponse,
  ScamReportRecord,
} from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { reportsService, type ReportsService } from "./reports.service.js";

function requireVerifiedUid(req: AuthenticatedRequest): string {
  if (!req.authUser?.uid) {
    throw new AppError({
      message: "Authentication required.",
      statusCode: 401,
      code: "AUTH_REQUIRED",
    });
  }
  return req.authUser.uid;
}

export function createReportsController(service: ReportsService = reportsService) {
  return {
    async createReportHandler(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const uid = requireVerifiedUid(req);
        const body = req.body as CreateScamReportRequest;
        const data = await service.createReport(uid, body);

        const payload: ApiSuccessResponse<ScamReportRecord> = {
          success: true,
          message: "Scam incident report recorded in your personal log",
          data,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        };

        res.status(201).json(payload);
      } catch (error) {
        next(error);
      }
    },

    async listReportsHandler(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const uid = requireVerifiedUid(req);
        const query = req.query as unknown as ScamReportListQuery;
        const data = await service.listUserReports(uid, query);

        const payload: ApiSuccessResponse<ScamReportListResponse> = {
          success: true,
          message: "Scam reports retrieved",
          data,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        };

        res.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    },

    async getReportByIdHandler(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const uid = requireVerifiedUid(req);
        const reportId = req.params.id ?? "";
        const data = await service.getUserReportById(uid, reportId);

        const payload: ApiSuccessResponse<ScamReportRecord> = {
          success: true,
          message: "Scam report retrieved",
          data,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        };

        res.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    },

    async deleteReportByIdHandler(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const uid = requireVerifiedUid(req);
        const reportId = req.params.id ?? "";
        const data = await service.deleteUserReportById(uid, reportId);

        const payload: ApiSuccessResponse<{ deletedId: string }> = {
          success: true,
          message: "Scam report permanently deleted",
          data,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        };

        res.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    },
  };
}
