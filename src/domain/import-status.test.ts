import { describe, expect, it } from "vitest";
import {
  describeAIJobStatus,
  describeAIProposalStatus,
  formatValidationErrors,
} from "./import-status.js";

describe("import lifecycle descriptions", () => {
  it("distinguishes queued, automatic retry, processing, completed, and failed jobs", () => {
    expect(describeAIJobStatus("PENDING", 0)).toContain("waiting for an eligible backend worker");
    expect(describeAIJobStatus("PENDING", 2)).toContain("Automatic retry is scheduled");
    expect(describeAIJobStatus("PROCESSING", 1)).toContain("processing this job");
    expect(describeAIJobStatus("COMPLETED", 1)).toContain("linked AIProposal");
    expect(describeAIJobStatus("FAILED", 5)).toContain("Check any linked AIProposal");
    expect(describeAIJobStatus("UNKNOWN", 0)).toContain("unrecognized");
  });

  it("explains proposal terminal states without suggesting a manual approval step", () => {
    expect(describeAIProposalStatus("ACTIVATED")).toContain("committed");
    expect(describeAIProposalStatus("REJECTED")).toContain("were not applied");
    expect(describeAIProposalStatus("PENDING")).toContain("backend validation");
    expect(describeAIProposalStatus("VALIDATED")).toContain("activation transaction");
  });

  it("formats validation errors safely", () => {
    expect(formatValidationErrors(null)).toEqual([]);
    expect(formatValidationErrors(["invalid sense", "missing meaning"])).toEqual(["invalid sense", "missing meaning"]);
    expect(formatValidationErrors({ message: "legacy error" })).toEqual(["[object Object]"]);
  });
});
