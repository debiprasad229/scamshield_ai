import { z } from "zod";
import { API_MODULE_KEYS, RISK_LEVELS, SCAN_CHANNELS } from "../constants/index.js";

export const scanChannelSchema = z.enum(SCAN_CHANNELS);
export const riskLevelSchema = z.enum(RISK_LEVELS);
export const apiModuleKeySchema = z.enum(API_MODULE_KEYS);

export const healthCheckResponseSchema = z.object({
  success: z.literal(true),
  message: z.string().min(1),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const moduleStatusDataSchema = z.object({
  module: apiModuleKeySchema,
  name: z.string(),
  routePrefix: z.string(),
  status: z.enum(["scaffolded", "active"]),
  targetPhase: z.number().int().positive(),
  description: z.string(),
});

export const apiIndexDataSchema = z.object({
  service: z.string(),
  tagline: z.string(),
  version: z.string(),
  phase: z.number().int().positive(),
  modules: z.array(moduleStatusDataSchema),
});
