import {
  API_BASE_PATH,
  apiIndexDataSchema,
  awarenessGuideListResponseSchema,
  awarenessGuideSchema,
  dashboardStatsSchema,
  detectionResultSchema,
  emailAnalysisResultSchema,
  healthCheckResponseSchema,
  imageAnalysisResultSchema,
  persistedScanRecordSchema,
  scamReportListResponseSchema,
  scamReportRecordSchema,
  scanHistoryResponseSchema,
  urlAnalysisResultSchema,
  type ApiIndexData,
  type AwarenessGuide,
  type AwarenessGuideListResponse,
  type AwarenessGuideQuery,
  type CreateScamReportRequest,
  type DashboardStats,
  type DetectionResult,
  type EmailAnalysisResult,
  type EmailAnalyzeRequest,
  type HealthCheckResponse,
  type ImageAnalysisResult,
  type MessageAnalyzeRequest,
  type PersistedScanRecord,
  type ScamReportListQuery,
  type ScamReportListResponse,
  type ScamReportRecord,
  type ScanHistoryQuery,
  type ScanHistoryResponse,
  type UrlAnalysisResult,
  type UrlAnalyzeRequest,
} from "@scamshield/shared";
import { z } from "zod";
import { clientEnv } from "@/config/env";
import { getCurrentIdToken } from "@/lib/firebase";

export class ApiClientError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
  }
}

function resolveApiUrl(path: string): string {
  const baseUrl = clientEnv.VITE_API_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${API_BASE_PATH}${normalizedPath}`;
}

async function performFetch(
  path: string,
  init: RequestInit | undefined,
  options: { includeAuth: boolean; forceRefreshToken: boolean },
): Promise<Response> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const token = options.includeAuth
    ? await getCurrentIdToken(options.forceRefreshToken).catch(() => null)
    : null;

  return fetch(resolveApiUrl(path), {
    ...init,
    headers: {
      Accept: "application/json",
      ...(!isFormData && init?.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
}

type SafeParseSchema<T> = {
  safeParse: (input: unknown) => { success: true; data: T } | { success: false };
};

async function requestJson<T>(
  path: string,
  schema: SafeParseSchema<T>,
  init?: RequestInit,
  options: { includeAuth?: boolean } = {},
): Promise<T> {
  const includeAuth = options.includeAuth ?? true;
  let response = await performFetch(path, init, {
    includeAuth,
    forceRefreshToken: false,
  });

  // Single token refresh retry on 401; never loops
  if (response.status === 401 && includeAuth) {
    const refreshedToken = await getCurrentIdToken(true).catch(() => null);
    if (refreshedToken) {
      response = await performFetch(path, init, {
        includeAuth: true,
        forceRefreshToken: false,
      });
    }
  }

  if (!response.ok) {
    let errorMessage = `API request failed with status ${response.status}`;
    try {
      const errBody = (await response.json()) as { message?: string };
      if (typeof errBody.message === "string" && errBody.message.trim().length > 0) {
        errorMessage = errBody.message;
      }
    } catch {
      // keep default message
    }
    throw new ApiClientError(errorMessage, response.status);
  }

  const raw: unknown = await response.json();
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    throw new ApiClientError("Unexpected API response format", response.status);
  }

  return parsed.data;
}

const apiIndexEnvelopeSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
  data: apiIndexDataSchema,
  requestId: z.string().optional(),
});

const dataEnvelopeSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
  data: z.unknown(),
  requestId: z.string().optional(),
});

function parseEnvelopeData<T>(rawData: unknown, schema: SafeParseSchema<T>, label: string): T {
  const parsed = schema.safeParse(rawData);
  if (!parsed.success) {
    throw new ApiClientError(`Unexpected ${label} response format`, 200);
  }
  return parsed.data;
}

export function getApiHealth(): Promise<HealthCheckResponse> {
  return requestJson("/health", healthCheckResponseSchema, { method: "GET" }, { includeAuth: false });
}

export async function getApiIndex(): Promise<ApiIndexData> {
  const envelope = await requestJson("/", apiIndexEnvelopeSchema, { method: "GET" }, { includeAuth: false });
  return envelope.data;
}

export async function analyzeMessage(payload: MessageAnalyzeRequest): Promise<DetectionResult> {
  const envelope = await requestJson("/messages/analyze", dataEnvelopeSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parseEnvelopeData(envelope.data, detectionResultSchema, "message detection");
}

export async function analyzeUrl(payload: UrlAnalyzeRequest): Promise<UrlAnalysisResult> {
  const envelope = await requestJson("/urls/analyze", dataEnvelopeSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parseEnvelopeData(envelope.data, urlAnalysisResultSchema, "URL analysis");
}

export async function analyzeEmail(payload: EmailAnalyzeRequest): Promise<EmailAnalysisResult> {
  const envelope = await requestJson("/emails/analyze", dataEnvelopeSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parseEnvelopeData(envelope.data, emailAnalysisResultSchema, "email analysis");
}

export async function analyzeScreenshot(file: File): Promise<ImageAnalysisResult> {
  const formData = new FormData();
  formData.append("image", file);
  const envelope = await requestJson("/images/analyze", dataEnvelopeSchema, {
    method: "POST",
    body: formData,
  });
  return parseEnvelopeData(envelope.data, imageAnalysisResultSchema, "screenshot analysis");
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const envelope = await requestJson("/dashboard/stats", dataEnvelopeSchema, {
    method: "GET",
  });
  return parseEnvelopeData(envelope.data, dashboardStatsSchema, "dashboard statistics");
}

export async function getScanHistory(
  query: Partial<ScanHistoryQuery> = {},
): Promise<ScanHistoryResponse> {
  const search = new URLSearchParams();
  if (query.page) search.set("page", String(query.page));
  if (query.limit) search.set("limit", String(query.limit));
  if (query.scanType) search.set("scanType", query.scanType);
  if (query.riskLevel) search.set("riskLevel", query.riskLevel);
  if (query.fromDate) search.set("fromDate", query.fromDate);
  if (query.toDate) search.set("toDate", query.toDate);
  if (query.sortOrder) search.set("sortOrder", query.sortOrder);

  const qs = search.toString();
  const path = qs ? `/scans?${qs}` : "/scans";
  const envelope = await requestJson(path, dataEnvelopeSchema, { method: "GET" });
  return parseEnvelopeData(envelope.data, scanHistoryResponseSchema, "scan history");
}

export async function getScanById(id: string): Promise<PersistedScanRecord> {
  const envelope = await requestJson(`/scans/${encodeURIComponent(id)}`, dataEnvelopeSchema, {
    method: "GET",
  });
  return parseEnvelopeData(envelope.data, persistedScanRecordSchema, "scan record");
}

export async function deleteScanById(id: string): Promise<{ deletedId: string }> {
  const envelope = await requestJson(`/scans/${encodeURIComponent(id)}`, dataEnvelopeSchema, {
    method: "DELETE",
  });
  return parseEnvelopeData(
    envelope.data,
    z.object({ deletedId: z.string() }),
    "delete scan",
  );
}

export async function getAwarenessGuides(
  query: Partial<AwarenessGuideQuery> = {},
): Promise<AwarenessGuideListResponse> {
  const search = new URLSearchParams();
  if (query.category) search.set("category", query.category);
  if (query.q && query.q.trim()) search.set("q", query.q.trim());

  const qs = search.toString();
  const path = qs ? `/awareness/guides?${qs}` : "/awareness/guides";
  const envelope = await requestJson(path, dataEnvelopeSchema, { method: "GET" }, { includeAuth: false });
  return parseEnvelopeData(envelope.data, awarenessGuideListResponseSchema, "awareness guides");
}

export async function getAwarenessGuideBySlug(slug: string): Promise<AwarenessGuide> {
  const envelope = await requestJson(
    `/awareness/guides/${encodeURIComponent(slug)}`,
    dataEnvelopeSchema,
    { method: "GET" },
    { includeAuth: false },
  );
  return parseEnvelopeData(envelope.data, awarenessGuideSchema, "awareness guide");
}

export async function createScamReport(
  payload: CreateScamReportRequest,
): Promise<ScamReportRecord> {
  const envelope = await requestJson("/reports", dataEnvelopeSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parseEnvelopeData(envelope.data, scamReportRecordSchema, "create scam report");
}

export async function getMyReports(
  query: Partial<ScamReportListQuery> = {},
): Promise<ScamReportListResponse> {
  const search = new URLSearchParams();
  if (query.page) search.set("page", String(query.page));
  if (query.limit) search.set("limit", String(query.limit));
  if (query.category) search.set("category", query.category);
  if (query.status) search.set("status", query.status);
  if (query.sortOrder) search.set("sortOrder", query.sortOrder);

  const qs = search.toString();
  const path = qs ? `/reports?${qs}` : "/reports";
  const envelope = await requestJson(path, dataEnvelopeSchema, { method: "GET" });
  return parseEnvelopeData(envelope.data, scamReportListResponseSchema, "scam reports");
}

export async function getMyReportById(id: string): Promise<ScamReportRecord> {
  const envelope = await requestJson(`/reports/${encodeURIComponent(id)}`, dataEnvelopeSchema, {
    method: "GET",
  });
  return parseEnvelopeData(envelope.data, scamReportRecordSchema, "scam report");
}

export async function deleteMyReportById(id: string): Promise<{ deletedId: string }> {
  const envelope = await requestJson(`/reports/${encodeURIComponent(id)}`, dataEnvelopeSchema, {
    method: "DELETE",
  });
  return parseEnvelopeData(
    envelope.data,
    z.object({ deletedId: z.string() }),
    "delete scam report",
  );
}

export function getResolvedApiEndpoint(path: string): string {
  return resolveApiUrl(path);
}
