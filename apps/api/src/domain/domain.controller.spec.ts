import { BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { DomainController } from "./domain.controller.js";

const user = { id: "11111111-1111-4111-8111-111111111111", username: "learner", role: "USER" as const, sessionId: "session" };

function harness() {
  const domain = {
    createWordProfile: vi.fn().mockResolvedValue({ id: "profile-1" }),
    updateWordProfile: vi.fn().mockResolvedValue({ id: "profile-1" }),
  };
  return { controller: new DomainController(domain as never), domain };
}

describe("DomainController — CEFR band", () => {
  it("accepts a CEFR band when creating a WordProfile", async () => {
    const { controller, domain } = harness();
    await controller.createWordProfile({ user } as never, {
      headword: "resilient", lexicalType: "WORD", cefrBand: "C1",
    });
    expect(domain.createWordProfile).toHaveBeenCalledWith(expect.objectContaining({ cefrBand: "C1" }));
  });

  it("rejects an unsupported CEFR band on create and update", async () => {
    const { controller } = harness();
    await expect(controller.createWordProfile({ user } as never, {
      headword: "resilient", lexicalType: "WORD", cefrBand: "D1",
    })).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.updateWordProfile({ user } as never, user.id, {
      cefrBand: "D1",
    })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("allows clearing a previously assigned band", async () => {
    const { controller, domain } = harness();
    await controller.updateWordProfile({ user } as never, user.id, { cefrBand: null });
    expect(domain.updateWordProfile).toHaveBeenCalledWith(
      expect.anything(),
      user.id,
      { cefrBand: null },
    );
  });
});
