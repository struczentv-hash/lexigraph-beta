import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { getBuildingPropertySchema, validateBuildingProperties } from "./building-property-schema.js";

describe("Building Unified Property Schema registry", () => {
  it("exposes shared and component-specific typed properties", () => {
    expect(getBuildingPropertySchema("Section").background.type).toBe("Color");
    expect(getBuildingPropertySchema("Grid").columns).toMatchObject({ type: "Number", min: 1, max: 12, step: 1 });
    expect(getBuildingPropertySchema("Image").src.type).toBe("ImageReference");
  });

  it("accepts supported values and empty optional properties", () => {
    expect(() => validateBuildingProperties("grid-1", "Grid", {
      background: "#ffffff", padding: "24px", columns: 3,
    })).not.toThrow();
    expect(() => validateBuildingProperties("text-1", "Text", { text: "", color: "" })).not.toThrow();
  });

  it("rejects properties not declared by the component schema", () => {
    expect(() => validateBuildingProperties("text-1", "Text", { onClick: "run" }))
      .toThrow(BadRequestException);
  });

  it("rejects invalid colors, units and numeric constraints", () => {
    expect(() => validateBuildingProperties("section-1", "Section", { background: "not-a-color" }))
      .toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "2em" }))
      .toThrow(BadRequestException);
    expect(() => validateBuildingProperties("grid-1", "Grid", { columns: 13 }))
      .toThrow(BadRequestException);
  });

  it("rejects non-string values for string properties", () => {
    expect(() => validateBuildingProperties("heading-1", "Heading", { text: 42 }))
      .toThrow(BadRequestException);
  });
});
