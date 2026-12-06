import type { NextFunction, Response } from "express";
import type {
  ApiSuccessResponse,
  PersistedScanRecord,
  ScanHistoryQuery,
  ScanHistoryResponse,
} from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { scansService } from "./scans.service.js";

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

export async function listScansHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = requireVerifiedUid(req);
    const query = req.query as unknown as ScanHistoryQuery;
    const data = await scansService.listUserScans(uid, query);

    const payload: ApiSuccessResponse<ScanHistoryResponse> = {
      success: true,
      message: "Scan history retrieved",
      data,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}

export async function getScanByIdHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = requireVerifiedUid(req);
    const scanId = req.params.id ?? "";
    const data = await scansService.getUserScanById(uid, scanId);

    const payload: ApiSuccessResponse<PersistedScanRecord> = {
      success: true,
      message: "Scan record retrieved",
      data,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}

export async function deleteScanByIdHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = requireVerifiedUid(req);
    const scanId = req.params.id ?? "";
    const data = await scansService.deleteUserScanById(uid, scanId);

    const payload: ApiSuccessResponse<{ deletedId: string }> = {
      success: true,
      message: "Scan record deleted",
      data,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
