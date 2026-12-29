export type ReadinessClassification = "READY" | "FATAL_ERROR" | "WAITING";
export const WAITING_AFTER_MS = 12_000;
export const INITIAL_POLL_INTERVAL_MS = 12_000;
export const WAITING_POLL_INTERVAL_MS = 6_000;
type ReadinessPayload = { status?: unknown; service?: unknown; dependencies?: { database?: unknown }; error?: { code?: unknown } };
function isPayload(value: unknown): value is ReadinessPayload { return typeof value === "object" && value !== null; }
export function getInitializationProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return Math.min(99.9, (elapsedMs / WAITING_AFTER_MS) * 99.9);
}
export function classifyReadinessResponse(httpStatus: number, payload: unknown): ReadinessClassification {
  if (!isPayload(payload) || payload.service !== "lexigraph-api") return "WAITING";
  if (httpStatus === 200 && payload.status === "READY" && payload.dependencies?.database === "READY") return "READY";
  if (httpStatus === 503 && payload.status === "FATAL_ERROR" && payload.dependencies?.database === "ERROR" && payload.error?.code === "INITIALIZATION_FAILED") return "FATAL_ERROR";
  return "WAITING";
}
