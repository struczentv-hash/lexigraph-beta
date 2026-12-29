export type AdminReviewStep = "START" | "WAIT" | "ERROR" | "RECONNECT" | "READY";

export const ADMIN_REVIEW_STEPS: readonly AdminReviewStep[] = [
  "START",
  "WAIT",
  "ERROR",
  "RECONNECT",
  "READY",
];

export const ADMIN_REVIEW_PLAYBACK_INTERVAL_MS = 2_600;

export function getNextAdminReviewStep(current: AdminReviewStep): AdminReviewStep {
  const index = ADMIN_REVIEW_STEPS.indexOf(current);
  return ADMIN_REVIEW_STEPS[Math.min(ADMIN_REVIEW_STEPS.length - 1, index + 1)];
}
