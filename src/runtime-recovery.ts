export const RUNTIME_RECOVERY_RETRY_DELAYS_MS = [3_000, 6_000, 12_000] as const;
export const RUNTIME_RECOVERY_STEADY_DELAY_MS = 12_000;

export function isRuntimeAvailabilityFailure(
  url: string,
  status?: number,
  error?: unknown,
): boolean {
  const isApiRequest = /(?:^|\\/)api\\//.test(url) || /\\/api\\//.test(url);
  if (!isApiRequest || /\\/api\\/health\\/ready(?:[?#]|$)/.test(url)) return false;
  if (error instanceof TypeError) return true;
  return status === 502 || status === 503 || status === 504;
}

export function getRuntimeRecoveryDelay(attempt: number): number {
  if (!Number.isFinite(attempt) || attempt <= 0) return RUNTIME_RECOVERY_RETRY_DELAYS_MS[0];
  return RUNTIME_RECOVERY_RETRY_DELAYS_MS[Math.min(Math.floor(attempt), 2)] ?? RUNTIME_RECOVERY_STEADY_DELAY_MS;
}
