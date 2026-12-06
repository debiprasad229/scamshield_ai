import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { REPORT_CATEGORIES, REPORT_CHANNELS, REPORT_STATUSES } from "@scamshield/shared";

/**
 * Scam incident report persistence schema.
 * Stores user-submitted incident summaries with server-side best-effort redaction
 * of common sensitive patterns. Never triggers outbound fetches to suspiciousUrl.
 */
const reportSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    referenceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      enum: REPORT_CATEGORIES,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    suspiciousUrl: {
      type: String,
      required: false,
      trim: true,
      maxlength: 500,
    },
    channel: {
      type: String,
      enum: REPORT_CHANNELS,
      required: false,
    },
    encounteredAt: {
      type: Date,
      required: false,
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      required: true,
      default: "submitted",
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

reportSchema.index({ userId: 1, createdAt: -1 });
reportSchema.index({ userId: 1, category: 1, status: 1, createdAt: -1 });

export type ReportDocument = InferSchemaType<typeof reportSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const ReportModel: Model<ReportDocument> =
  (mongoose.models.Report as Model<ReportDocument> | undefined) ??
  mongoose.model<ReportDocument>("Report", reportSchema);
