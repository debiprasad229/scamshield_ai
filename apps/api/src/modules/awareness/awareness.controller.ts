import type { NextFunction, Request, Response } from "express";
import type {
  ApiSuccessResponse,
  AwarenessGuide,
  AwarenessGuideListResponse,
  AwarenessGuideQuery,
} from "@scamshield/shared";
import type { RequestWithId } from "../../middleware/request-logger.js";
import { awarenessService } from "./awareness.service.js";

export function listAwarenessGuidesHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction,
): void {
  try {
    const query = req.query as unknown as AwarenessGuideQuery;
    const data = awarenessService.listGuides(query);

    const payload: ApiSuccessResponse<AwarenessGuideListResponse> = {
      success: true,
      message: "Awareness guides retrieved",
      data,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}

export function getAwarenessGuideBySlugHandler(
  req: RequestWithId & Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const slug = req.params.slug ?? "";
    const data = awarenessService.getGuideBySlug(slug);

    const payload: ApiSuccessResponse<AwarenessGuide> = {
      success: true,
      message: "Awareness guide retrieved",
      data,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
