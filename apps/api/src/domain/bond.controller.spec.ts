import { BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { BondController } from "./bond.controller.js";

const user = { id: "11111111-1111-4111-8111-111111111111", username: "learner", role: "USER" as const, sessionId: "session" };
const senseA = "11111111-1111-4111-8111-111111111112";
const senseB = "11111111-1111-4111-8111-111111111113";

function harness() {
  const bonds = { createMeaningBond: vi.fn().mockResolvedValue({ id: "bond-1" }), updateMeaningBond: vi.fn().mockResolvedValue({ id: "bond-1" }) };
  return { controller: new BondController(bonds as never), bonds };
}

describe("BondController — Directional Attributes", () => {
  it.each(["INTENSITY", "FORMALITY", "SPECIFICITY"])("accepts approved dimension %s", async (dimension) => {
    const { controller, bonds } = harness();
    await controller.createMeaningBond({ user } as never, {
      senseNodeAId: senseA, senseNodeBId: senseB, type: "SIMILARITY", strength: 70,
      directionalAttributes: [{ dimension, relation: "A_LESS_THAN_B" }],
    });
    expect(bonds.createMeaningBond).toHaveBeenCalledWith(
      user,
      expect.objectContaining({
        directionalAttributes: [{ dimension, relation: "A_LESS_THAN_B" }],
      }),
    );
  });

  it("accepts endpoint replacement only when both endpoints are supplied", () => {
    const { controller, bonds } = harness();
    expect(() => controller.updateMeaningBond({ user } as never, "11111111-1111-4111-8111-111111111114", {
      senseNodeAId: senseB,
    })).toThrow(BadRequestException);
    controller.updateMeaningBond({ user } as never, "11111111-1111-4111-8111-111111111114", {
      senseNodeAId: senseB, senseNodeBId: senseA,
      directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" }],
    });
    expect(bonds.updateMeaningBond).toHaveBeenCalledWith(user, "11111111-1111-4111-8111-111111111114", expect.objectContaining({
      senseNodeAId: senseB, senseNodeBId: senseA,
    }));
  });

  it.each(["CONNOTATION", "CONTEXTUAL_SCOPE", "GENERALITY"])(
    "rejects the unapproved dimension %s on create and update",
    (dimension) => {
      const { controller, bonds } = harness();
      expect(() => controller.createMeaningBond({ user } as never, {
        senseNodeAId: senseA, senseNodeBId: senseB, type: "SIMILARITY", strength: 70,
        directionalAttributes: [{ dimension, relation: "A_LESS_THAN_B" }],
      })).toThrow(BadRequestException);
      expect(() => controller.updateMeaningBond({ user } as never, "11111111-1111-4111-8111-111111111114", {
        directionalAttributes: [{ dimension, relation: "A_LESS_THAN_B" }],
      })).toThrow(BadRequestException);
      expect(bonds.createMeaningBond).not.toHaveBeenCalled();
      expect(bonds.updateMeaningBond).not.toHaveBeenCalled();
    },
  );
});
