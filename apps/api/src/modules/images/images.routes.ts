import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { env } from "../../config/env.js";
import { optionalAuth } from "../../middleware/auth.js";
import { createRateLimitMiddleware } from "../../middleware/rate-limit.js";
import { AppError } from "../../utils/app-error.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { analyzeImageHandler } from "./images.controller.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("images");

const TEMP_UPLOAD_DIR = path.join(os.tmpdir(), "scamshield-uploads");
fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
      cb(null, TEMP_UPLOAD_DIR);
    },
    filename: (_req, _file, cb) => {
      cb(null, `upload-${randomUUID()}.tmp`);
    },
  }),
  limits: {
    fileSize: env.MAX_IMAGE_UPLOAD_BYTES,
    files: 1,
  },
});

const imageAnalyzeRateLimiter = createRateLimitMiddleware({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
});

function handleImageUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single("image")(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        next(
          new AppError({
            message: `Uploaded image exceeds the ${env.MAX_IMAGE_UPLOAD_BYTES} byte limit.`,
            statusCode: 400,
            code: "IMAGE_TOO_LARGE",
          }),
        );
        return;
      }
      next(
        new AppError({
          message: `Invalid multipart upload: ${err.message}`,
          statusCode: 400,
          code: "INVALID_UPLOAD",
        }),
      );
      return;
    }

    next(err);
  });
}

export const imagesRouter = Router();

imagesRouter.get("/status", getModuleStatus);

imagesRouter.post(
  "/analyze",
  optionalAuth,
  imageAnalyzeRateLimiter,
  handleImageUpload,
  analyzeImageHandler,
);

imagesRouter.all("*", notImplementedHandler);
