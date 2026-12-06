import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import {
  AI_STATUS_VALUES,
  ANALYSIS_MODES,
  DETECTION_CATEGORIES,
  DETECTION_CLASSIFICATIONS,
  DETECTION_RISK_LEVELS,
  DETECTION_SEVERITIES,
  INDICATOR_SOURCES,
  PERSISTED_SCAN_TYPES,
} from "@scamshield/shared";

const detectedIndicatorSubSchema = new Schema(
  {
    ruleId: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, enum: DETECTION_CATEGORIES, required: true },
    severity: { type: String, enum: DETECTION_SEVERITIES, required: true },
    confidence: { type: Number, min: 0, max: 1, required: true },
    evidenceText: { type: String, required: true },
    explanation: { type: String, required: true },
    scoreContribution: { type: Number, min: 0, max: 100, required: true },
    source: { type: String, enum: INDICATOR_SOURCES, required: true, default: "deterministic" },
  },
  { _id: false },
);

/**
 * Scan persistence schema.
 * Deliberately excludes raw message bodies, full emails, OTPs, passwords, and uploaded images.
 */
const scanSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    scanType: {
      type: String,
      enum: PERSISTED_SCAN_TYPES,
      required: true,
      index: true,
    },
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: DETECTION_RISK_LEVELS,
      required: true,
      index: true,
    },
    classification: {
      type: String,
      enum: DETECTION_CLASSIFICATIONS,
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    detectedIndicators: {
      type: [detectedIndicatorSubSchema],
      default: [],
    },
    explanation: {
      type: String,
      required: true,
    },
    recommendations: {
      type: [String],
      default: [],
    },
    analysisMode: {
      type: String,
      enum: ANALYSIS_MODES,
      required: true,
    },
    aiStatus: {
      type: String,
      enum: AI_STATUS_VALUES,
      required: true,
    },
    fallbackUsed: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

scanSchema.index({ userId: 1, createdAt: -1 });
scanSchema.index({ userId: 1, scanType: 1, riskLevel: 1, createdAt: -1 });

export type ScanDocument = InferSchemaType<typeof scanSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ScanModel: Model<ScanDocument> =
  (mongoose.models.Scan as Model<ScanDocument> | undefined) ??
  mongoose.model<ScanDocument>("Scan", scanSchema);
