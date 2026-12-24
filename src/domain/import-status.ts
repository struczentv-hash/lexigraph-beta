export function describeAIJobStatus(status: string, attemptCount: number): string {
  switch (status) {
    case "PENDING":
      return attemptCount > 0
        ? "Automatic retry is scheduled. No manual retry action is available."
        : "Queued and waiting for an eligible backend worker.";
    case "PROCESSING":
      return "The backend worker is processing this job.";
    case "COMPLETED":
      return "Processing finished. Check the linked AIProposal for the graph outcome.";
    case "FAILED":
      return "The job failed permanently or reached its retry limit. Check any linked AIProposal before concluding whether graph changes were applied.";
    case "CANCELLED":
      return "An ADMIN cancelled this queued job before processing.";
    default:
      return "The backend returned an unrecognized job state.";
  }
}

export function describeAIProposalStatus(status: string): string {
  switch (status) {
    case "ACTIVATED": return "The backend validated and committed the proposed graph changes.";
    case "REJECTED": return "The proposal was rejected. Its graph changes were not applied.";
    case "VALIDATED": return "Backend validation succeeded; the activation transaction is in progress.";
    case "PENDING": return "The proposal is stored and awaiting backend validation.";
    default: return "The proposal has an unrecognized status.";
  }
}

export function formatValidationErrors(value: unknown): string[] {
  if (!Array.isArray(value)) return value == null ? [] : [String(value)];
  return value.map((item) => typeof item === "string" ? item : JSON.stringify(item));
}
