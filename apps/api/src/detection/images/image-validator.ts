import path from "node:path";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  type AllowedImageMimeType,
} from "@scamshield/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";

const MIN_IMAGE_BYTES = 16;

function isPngSignature(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function isJpegSignature(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isWebpSignature(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function matchesExpectedSignature(buf: Buffer, mimeType: AllowedImageMimeType): boolean {
  switch (mimeType) {
    case "image/png":
      return isPngSignature(buf);
    case "image/jpeg":
      return isJpegSignature(buf);
    case "image/webp":
      return isWebpSignature(buf);
  }
}

export interface ValidatedImageUpload {
  readonly buffer: Buffer;
  readonly mimeType: AllowedImageMimeType;
  readonly sizeBytes: number;
  readonly originalName: string;
}

/**
 * Validates uploaded image size, allowed raster MIME type, and binary magic-byte
 * signature to reject SVG, executables, spoofed extensions, and corrupted files.
 */
export function validateImageUpload(params: {
  readonly buffer: Buffer;
  readonly mimeType: string;
  readonly originalName: string;
}): ValidatedImageUpload {
  const { buffer, mimeType, originalName } = params;

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as AllowedImageMimeType)) {
    throw new AppError({
      message: "Unsupported image format. Only PNG, JPEG, and WebP screenshots are allowed.",
      statusCode: 400,
      code: "UNSUPPORTED_IMAGE_TYPE",
    });
  }

  if (buffer.length === 0) {
    throw new AppError({
      message: "Uploaded image file is empty.",
      statusCode: 400,
      code: "EMPTY_IMAGE_FILE",
    });
  }

  if (buffer.length > env.MAX_IMAGE_UPLOAD_BYTES) {
    throw new AppError({
      message: `Uploaded image exceeds the ${env.MAX_IMAGE_UPLOAD_BYTES} byte limit.`,
      statusCode: 400,
      code: "IMAGE_TOO_LARGE",
    });
  }

  if (buffer.length < MIN_IMAGE_BYTES) {
    throw new AppError({
      message: "Uploaded image appears corrupted or truncated.",
      statusCode: 400,
      code: "CORRUPTED_IMAGE",
    });
  }

  const typedMime = mimeType as AllowedImageMimeType;
  if (!matchesExpectedSignature(buffer, typedMime)) {
    throw new AppError({
      message:
        "Image binary signature does not match declared MIME type or is a disallowed file type.",
      statusCode: 400,
      code: "IMAGE_SIGNATURE_MISMATCH",
    });
  }

  const safeName = path.basename(originalName || "screenshot").slice(0, 120) || "screenshot";

  return {
    buffer,
    mimeType: typedMime,
    sizeBytes: buffer.length,
    originalName: safeName,
  };
}
