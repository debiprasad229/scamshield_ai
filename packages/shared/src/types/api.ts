import type { ApiModuleKey, RiskLevel, ScanChannel } from "../constants/index.js";

export interface HealthCheckResponse {
  success: true;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  requestId?: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  requestId?: string;
  details?: ApiErrorDetail[];
}

export interface ModuleStatusData {
  module: ApiModuleKey;
  name: string;
  routePrefix: string;
  status: "scaffolded" | "active";
  targetPhase: number;
  description: string;
}

export interface ApiIndexData {
  service: string;
  tagline: string;
  version: string;
  phase: number;
  modules: ModuleStatusData[];
}

export interface ScanSummaryPlaceholder {
  id: string;
  channel: ScanChannel;
  riskLevel: RiskLevel;
  createdAt: string;
}
