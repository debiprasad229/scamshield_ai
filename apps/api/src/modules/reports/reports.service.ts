import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import {
  scamReportRecordSchema,
  type CreateScamReportRequest,
  type ReportCategory,
  type ReportChannel,
  type ReportStatus,
  type ScamReportListQuery,
  type ScamReportListResponse,
  type ScamReportRecord,
} from "@scamshield/shared";
import { isDatabaseConnected } from "../../db/connection.js";
import { ReportModel, type ReportDocument } from "../../db/models/report.model.js";
import { AppError } from "../../utils/app-error.js";

const MAX_REFERENCE_ID_ATTEMPTS = 5;

export function generateReportReferenceId(now = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `SR-${yyyy}${mm}${dd}-${suffix}`;
}

/**
 * Best-effort server-side redaction of common sensitive credential patterns
 * before report persistence. This is a defense-in-depth safeguard and cannot
 * guarantee detection of all possible sensitive formats.
 */
export function redactSensitiveReportText(input: string): string {
  let sanitized = input;

  // Mask 13-19 digit payment card-like numbers (with optional spaces or hyphens)
  sanitized = sanitized.replace(/\b(?:\d[ -]?){12,18}\d\b/g, "[REDACTED_CARD]");

  // Mask CVV/CVC values
  sanitized = sanitized.replace(
    /\b(cvv|cvc|security\s*code)\b(\s*[:=-]|\s+is|\s+was)?\s*\d{3,4}\b/gi,
    "$1 [REDACTED_CVV]",
  );

  // Mask OTP / PIN / passcode / verification code digits near keywords
  sanitized = sanitized.replace(
    /\b(otp|one[- ]time\s*(?:password|passcode|code)|verification\s*code|passcode|mpin|pin)\b(\s*[:=-]|\s+is|\s+was)?\s*\d{4,8}\b/gi,
    "$1 [REDACTED_CODE]",
  );

  // Mask explicit password assignments
  sanitized = sanitized.replace(
    /\b(password|passwd|pwd)\b(\s*[:=-]|\s+is|\s+was)\s*\S+/gi,
    "$1$2 [REDACTED_SECRET]",
  );

  return sanitized;
}

export function mapReportDocument(doc: ReportDocument): ScamReportRecord {
  return scamReportRecordSchema.parse({
    id: doc._id.toString(),
    referenceId: doc.referenceId,
    userId: doc.userId,
    category: doc.category,
    title: doc.title,
    description: doc.description,
    ...(doc.suspiciousUrl ? { suspiciousUrl: doc.suspiciousUrl } : {}),
    ...(doc.channel ? { channel: doc.channel } : {}),
    ...(doc.encounteredAt ? { encounteredAt: doc.encounteredAt.toISOString() } : {}),
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
}

export interface ReportStorageCreateInput {
  userId: string;
  referenceId: string;
  category: ReportCategory;
  title: string;
  description: string;
  suspiciousUrl?: string;
  channel?: ReportChannel;
  encounteredAt?: Date;
  status: ReportStatus;
}

export interface ReportStorageAdapter {
  isConnected(): boolean;
  create(input: ReportStorageCreateInput): Promise<ScamReportRecord>;
  list(params: {
    userId: string;
    category?: ReportCategory;
    status?: ReportStatus;
    skip: number;
    limit: number;
    sortDirection: 1 | -1;
  }): Promise<{ items: ScamReportRecord[]; totalItems: number }>;
  findOneByUserAndId(userId: string, reportId: string): Promise<ScamReportRecord | null>;
  deleteOneByUserAndId(userId: string, reportId: string): Promise<boolean>;
}

const defaultReportStorage: ReportStorageAdapter = {
  isConnected: () => isDatabaseConnected(),
  async create(input) {
    const doc = await ReportModel.create({
      userId: input.userId,
      referenceId: input.referenceId,
      category: input.category,
      title: input.title,
      description: input.description,
      ...(input.suspiciousUrl ? { suspiciousUrl: input.suspiciousUrl } : {}),
      ...(input.channel ? { channel: input.channel } : {}),
      ...(input.encounteredAt ? { encounteredAt: input.encounteredAt } : {}),
      status: input.status,
    });
    return mapReportDocument(doc);
  },
  async list(params) {
    const filter: {
      userId: string;
      category?: ReportCategory;
      status?: ReportStatus;
    } = {
      userId: params.userId,
      ...(params.category ? { category: params.category } : {}),
      ...(params.status ? { status: params.status } : {}),
    };

    const [docs, totalItems] = await Promise.all([
      ReportModel.find(filter)
        .sort({ createdAt: params.sortDirection })
        .skip(params.skip)
        .limit(params.limit)
        .exec(),
      ReportModel.countDocuments(filter).exec(),
    ]);

    return {
      items: docs.map(mapReportDocument),
      totalItems,
    };
  },
  async findOneByUserAndId(userId, reportId) {
    const doc = await ReportModel.findOne({ _id: reportId, userId }).exec();
    return doc ? mapReportDocument(doc) : null;
  },
  async deleteOneByUserAndId(userId, reportId) {
    const deleted = await ReportModel.findOneAndDelete({ _id: reportId, userId }).exec();
    return Boolean(deleted);
  },
};

export interface ReportsService {
  createReport(userId: string, input: CreateScamReportRequest): Promise<ScamReportRecord>;
  listUserReports(userId: string, query: ScamReportListQuery): Promise<ScamReportListResponse>;
  getUserReportById(userId: string, reportId: string): Promise<ScamReportRecord>;
  deleteUserReportById(userId: string, reportId: string): Promise<{ deletedId: string }>;
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: unknown };
  return err.code === 11000;
}

function assertValidObjectId(reportId: string): void {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    throw new AppError({
      message: "Invalid report identifier format.",
      statusCode: 400,
      code: "INVALID_REPORT_ID",
    });
  }
}

export function createReportsService(
  storage: ReportStorageAdapter = defaultReportStorage,
  referenceIdGenerator: () => string = generateReportReferenceId,
): ReportsService {
  function assertDatabaseAvailable(): void {
    if (!storage.isConnected()) {
      throw new AppError({
        message: "Database service is currently unavailable.",
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });
    }
  }

  return {
    async createReport(userId, input) {
      assertDatabaseAvailable();

      const sanitizedTitle = redactSensitiveReportText(input.title.trim());
      const sanitizedDescription = redactSensitiveReportText(input.description.trim());
      const encounteredAtDate = input.encounteredAt ? new Date(input.encounteredAt) : undefined;

      for (let attempt = 1; attempt <= MAX_REFERENCE_ID_ATTEMPTS; attempt += 1) {
        const referenceId = referenceIdGenerator();
        try {
          return await storage.create({
            userId,
            referenceId,
            category: input.category,
            title: sanitizedTitle,
            description: sanitizedDescription,
            ...(input.suspiciousUrl ? { suspiciousUrl: input.suspiciousUrl } : {}),
            ...(input.channel ? { channel: input.channel } : {}),
            ...(encounteredAtDate ? { encounteredAt: encounteredAtDate } : {}),
            status: "submitted",
          });
        } catch (error) {
          if (isDuplicateKeyError(error) && attempt < MAX_REFERENCE_ID_ATTEMPTS) {
            continue;
          }
          if (isDuplicateKeyError(error)) {
            throw new AppError({
              message: "Unable to allocate a unique report reference ID. Please retry.",
              statusCode: 500,
              code: "REPORT_REFERENCE_COLLISION",
            });
          }
          throw error;
        }
      }

      throw new AppError({
        message: "Unable to create report at this time.",
        statusCode: 500,
        code: "REPORT_CREATION_FAILED",
      });
    },

    async listUserReports(userId, query) {
      assertDatabaseAvailable();

      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const skip = (page - 1) * limit;
      const sortDirection: 1 | -1 = query.sortOrder === "asc" ? 1 : -1;

      const { items, totalItems } = await storage.list({
        userId,
        ...(query.category ? { category: query.category } : {}),
        ...(query.status ? { status: query.status } : {}),
        skip,
        limit,
        sortDirection,
      });

      const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

      return {
        items,
        pagination: {
          page,
          limit,
          totalItems,
          totalPages,
          hasNextPage: totalPages > 0 && page < totalPages,
          hasPrevPage: page > 1 && totalPages > 0,
        },
      };
    },

    async getUserReportById(userId, reportId) {
      assertDatabaseAvailable();
      assertValidObjectId(reportId);

      const report = await storage.findOneByUserAndId(userId, reportId);
      if (!report) {
        throw new AppError({
          message: "Report not found.",
          statusCode: 404,
          code: "REPORT_NOT_FOUND",
        });
      }

      return report;
    },

    async deleteUserReportById(userId, reportId) {
      assertDatabaseAvailable();
      assertValidObjectId(reportId);

      const deleted = await storage.deleteOneByUserAndId(userId, reportId);
      if (!deleted) {
        throw new AppError({
          message: "Report not found.",
          statusCode: 404,
          code: "REPORT_NOT_FOUND",
        });
      }

      return { deletedId: reportId };
    },
  };
}

export const reportsService = createReportsService();
