export const RUNTIME_RECOVERY_RETRY_DELAYS_MS = [3_000, 6_000, 12_000] as const;
export const RUNTIME_RECOVERY_STEADY_DELAY_MS = 12_000;
export const RUNTIME_AVAILABILITY_EVENT = "lexigraph:api-unavailable";

export function isRuntimeAvailabilityFailure(
  url: string,
  status?: number,
  error?: unknown,
): boolean {
  const isApiRequest = /(?:^|\/)api\//.test(url) || /\/api\//.test(url);
  if (!isApiRequest || /\/api\/health\/ready(?:[?#]|$)/.test(url)) return false;
  if (error instanceof TypeError) return true;
  return status === 502 || status === 503 || status === 504;
}

export function getRuntimeRecoveryDelay(attempt: number): number {
  if (!Number.isFinite(attempt) || attempt <= 0) return RUNTIME_RECOVERY_RETRY_DELAYS_MS[0];
  return RUNTIME_RECOVERY_RETRY_DELAYS_MS[Math.min(Math.floor(attempt), 2)] ?? RUNTIME_RECOVERY_STEADY_DELAY_MS;
}

export function installRuntimeAvailabilitySignal(target: Window = window): void {
  const marker = "__lexigraphRuntimeAvailabilityInstalled";
  const markedTarget = target as Window & { [marker]?: boolean };
  if (markedTarget[marker]) return;
  markedTarget[marker] = true;

  const originalFetch = target.fetch.bind(target);
  target.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    try {
      const response = await originalFetch(input, init);
      if (isRuntimeAvailabilityFailure(url, response.status)) {
        target.dispatchEvent(new Event(RUNTIME_AVAILABILITY_EVENT));
      }
      return response;
    } catch (error) {
      if (isRuntimeAvailabilityFailure(url, undefined, error)) {
        target.dispatchEvent(new Event(RUNTIME_AVAILABILITY_EVENT));
      }
      throw error;
    }
  }) as typeof fetch;
}
