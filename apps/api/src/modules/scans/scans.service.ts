import mongoose from "mongoose";
import {
  persistedScanRecordSchema,
  type DetectionResult,
  type PersistedScanRecord,
  type PersistedScanType,
  type ScanHistoryQuery,
  type ScanHistoryResponse,
} from "@scamshield/shared";
import { isDatabaseConnected } from "../../db/connection.js";
import { ScanModel, type ScanDocument } from "../../db/models/scan.model.js";
import { AppError } from "../../utils/app-error.js";

export function mapScanDocument(doc: ScanDocument): PersistedScanRecord {
  return persistedScanRecordSchema.parse({
    id: doc._id.toString(),
    userId: doc.userId,
    scanType: doc.scanType,
    riskScore: doc.riskScore,
    riskLevel: doc.riskLevel,
    classification: doc.classification,
    summary: doc.summary,
    detectedIndicators: doc.detectedIndicators.map((ind) => ({
      ruleId: ind.ruleId,
      title: ind.title,
      category: ind.category,
      severity: ind.severity,
      confidence: ind.confidence,
      evidenceText: ind.evidenceText,
      explanation: ind.explanation,
      scoreContribution: ind.scoreContribution,
      source: ind.source,
    })),
    explanation: doc.explanation,
    recommendations: [...doc.recommendations],
    analysisMode: doc.analysisMode,
    aiStatus: doc.aiStatus,
    fallbackUsed: doc.fallbackUsed,
    createdAt: doc.createdAt.toISOString(),
  });
}

export interface ScanPersistenceStore {
  saveScan(params: {
    userId: string;
    scanType: PersistedScanType;
    result: DetectionResult;
  }): Promise<{ scanId: string; persisted: true } | { persisted: false }>;
  listUserScans(userId: string, query: ScanHistoryQuery): Promise<ScanHistoryResponse>;
  getUserScanById(userId: string, scanId: string): Promise<PersistedScanRecord>;
  deleteUserScanById(userId: string, scanId: string): Promise<{ deletedId: string }>;
}

function assertValidObjectId(scanId: string): void {
  if (!mongoose.Types.ObjectId.isValid(scanId)) {
    throw new AppError({
      message: "Invalid scan identifier format.",
      statusCode: 400,
      code: "INVALID_SCAN_ID",
    });
  }
}

function assertDatabaseAvailable(): void {
  if (!isDatabaseConnected()) {
    throw new AppError({
      message: "Database service is currently unavailable.",
      statusCode: 503,
      code: "DATABASE_UNAVAILABLE",
    });
  }
}

export const scansService: ScanPersistenceStore = {
  /**
   * Persists sanitized detection metadata for an authenticated user.
   * Never stores raw message bodies, full emails, OTPs, passwords, or images.
   * If MongoDB is unavailable or fails, returns { persisted: false } rather than
   * falsely claiming the scan was saved.
   */
  async saveScan(params): Promise<{ scanId: string; persisted: true } | { persisted: false }> {
    if (!isDatabaseConnected()) {
      return { persisted: false };
    }

    try {
      const doc = await ScanModel.create({
        userId: params.userId,
        scanType: params.scanType,
        riskScore: params.result.riskScore,
        riskLevel: params.result.riskLevel,
        classification: params.result.classification,
        summary: params.result.summary,
        detectedIndicators: params.result.detectedIndicators,
        explanation: params.result.explanation,
        recommendations: params.result.recommendations,
        analysisMode: params.result.analysisMode,
        aiStatus: params.result.aiStatus,
        fallbackUsed: params.result.fallbackUsed,
      });

      return {
        scanId: doc._id.toString(),
        persisted: true,
      };
    } catch {
      return { persisted: false };
    }
  },

  async listUserScans(userId: string, query: ScanHistoryQuery): Promise<ScanHistoryResponse> {
    assertDatabaseAvailable();

    const filter: Record<string, unknown> = { userId };
    if (query.scanType) {
      filter.scanType = query.scanType;
    }
    if (query.riskLevel) {
      filter.riskLevel = query.riskLevel;
    }
    if (query.fromDate || query.toDate) {
      const createdAtRange: Record<string, Date> = {};
      if (query.fromDate) createdAtRange.$gte = new Date(query.fromDate);
      if (query.toDate) createdAtRange.$lte = new Date(query.toDate);
      filter.createdAt = createdAtRange;
    }

    const skip = (query.page - 1) * query.limit;
    const sortDirection = query.sortOrder === "asc" ? 1 : -1;

    const [docs, totalItems] = await Promise.all([
      ScanModel.find(filter)
        .sort({ createdAt: sortDirection })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      ScanModel.countDocuments(filter).exec(),
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / query.limit);

    return {
      items: docs.map(mapScanDocument),
      pagination: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1 && totalPages > 0,
      },
    };
  },

  async getUserScanById(userId: string, scanId: string): Promise<PersistedScanRecord> {
    assertDatabaseAvailable();
    assertValidObjectId(scanId);

    // Scoped strictly to verified userId so another user's scan cannot be read
    const doc = await ScanModel.findOne({ _id: scanId, userId }).exec();
    if (!doc) {
      throw new AppError({
        message: "Scan record not found.",
        statusCode: 404,
        code: "SCAN_NOT_FOUND",
      });
    }

    return mapScanDocument(doc);
  },

  async deleteUserScanById(userId: string, scanId: string): Promise<{ deletedId: string }> {
    assertDatabaseAvailable();
    assertValidObjectId(scanId);

    // Ownership enforced atomically in the delete filter
    const deleted = await ScanModel.findOneAndDelete({ _id: scanId, userId }).exec();
    if (!deleted) {
      throw new AppError({
        message: "Scan record not found.",
        statusCode: 404,
        code: "SCAN_NOT_FOUND",
      });
    }

    return { deletedId: deleted._id.toString() };
  },
};

export async function attachPersistenceMetadata<T extends DetectionResult>(params: {
  userId: string | undefined;
  scanType: PersistedScanType;
  result: T;
  store?: ScanPersistenceStore;
}): Promise<T> {
  if (!params.userId) {
    return {
      ...params.result,
      persisted: false,
    };
  }

  const store = params.store ?? scansService;
  const saved = await store.saveScan({
    userId: params.userId,
    scanType: params.scanType,
    result: params.result,
  });

  if (saved.persisted) {
    return {
      ...params.result,
      scanId: saved.scanId,
      persisted: true,
    };
  }

  return {
    ...params.result,
    persisted: false,
  };
}
