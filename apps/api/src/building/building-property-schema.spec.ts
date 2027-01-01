import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { evaluateBuildingPropertyCondition, getBuildingPropertyAvailability, getBuildingPropertyDefaults, getBuildingPropertySchema, listBuildingPropertySchemas, resolveResponsiveProperty, validateBuildingProperties } from "./building-property-schema.js";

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

  it("accepts only numeric values followed by declared units or auto", () => {
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "0" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "12px 24px" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "1rem 2px 3% 0" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { width: "12px 24px" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { height: "12px 24px" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "abcpx" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { width: "320px" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { width: ".5rem" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { width: "auto" })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { padding: "auto" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { width: "abcpx" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { width: "320px-extra" })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { width: "px" })).toThrow(BadRequestException);
  });

  it("validates typed Canvas size and transform properties", () => {
    expect(() => validateBuildingProperties("section-1", "Section", {
      width: "80%", height: "640px", offsetX: 12, offsetY: -8, rotation: 45,
    })).not.toThrow();
    expect(() => validateBuildingProperties("section-1", "Section", { rotation: 361 })).toThrow(BadRequestException);
    expect(() => validateBuildingProperties("section-1", "Section", { offsetX: 10001 })).toThrow(BadRequestException);
  });
});

describe("Responsive Property cascade", () => {
  const values = { desktop: "24px", tablet: "16px", mobile: undefined };
  it("uses the nearest explicit breakpoint override", () => {
    expect(resolveResponsiveProperty(values, "desktop")).toBe("24px");
    expect(resolveResponsiveProperty(values, "tablet")).toBe("16px");
    expect(resolveResponsiveProperty(values, "mobile")).toBe("16px");
  });
  it("falls back to Desktop when Tablet and Mobile are not overridden", () => {
    expect(resolveResponsiveProperty({ desktop: "24px" }, "mobile")).toBe("24px");
  });
  it("validates responsive override values against the same component schema", () => {
    expect(() => validateBuildingProperties("grid-1", "Grid", { columns: 3 })).not.toThrow();
    expect(() => validateBuildingProperties("grid-1", "Grid", { unknown: true })).toThrow(BadRequestException);
  });
});

describe("Structured Property Conditions", () => {
  const values = { columns: 3, enabled: true, tags: ["a", "b"] };
  it("evaluates typed comparisons without executable expressions", () => {
    expect(evaluateBuildingPropertyCondition(values, { property: "columns", operator: "greaterThan", value: 2 })).toBe(true);
    expect(evaluateBuildingPropertyCondition(values, { property: "enabled", operator: "truthy" })).toBe(true);
    expect(evaluateBuildingPropertyCondition(values, { property: "tags", operator: "includes", value: "b" })).toBe(true);
    expect(evaluateBuildingPropertyCondition(values, { property: "columns", operator: "lessThan", value: 2 })).toBe(false);
  });
});


describe("Complete Property Schema metadata", () => {
  it("publishes versioned schemas for all 25 V1 component types", () => {
    const schemas = listBuildingPropertySchemas();
    expect(Object.keys(schemas)).toHaveLength(25);
    for (const type of ["VocabularyPageTitle", "VocabularyWordList", "VocabularyAddEditForm", "VocabularySelectedWord", "VocabularySenseList"]) expect(schemas[type]).toBeDefined();
    expect(schemas.ApplicationRegion.regionKey.values).toEqual(["VOCABULARY", "GRAPH"]);
    for (const schema of Object.values(schemas)) for (const definition of Object.values(schema)) expect(definition.schemaVersion).toBe(1);
  });
  it("resolves hybrid defaults in system, Admin, then reusable order", () => {
    expect(getBuildingPropertyDefaults("Grid", { columns: 4 }, { columns: 3, background: "#eeeeee" })).toMatchObject({ columns: 3, background: "#eeeeee" });
    expect(getBuildingPropertyDefaults("Grid")).toMatchObject({ columns: 2, background: "#FFFFFF" });
  });
  it("returns conditional visibility/editability without executing expressions", () => {
    expect(getBuildingPropertyAvailability("Section", {}).editable).not.toContain("locked");
    expect(getBuildingPropertyAvailability("Button", { disabled: true }).visible).toContain("disabled");
  });
  it("rejects system-managed fields from client-authored values", () => {
    expect(() => validateBuildingProperties("section-1", "Section", { locked: true })).toThrow(BadRequestException);
  });
});


describe("Admin Property Defaults validation", () => {
  it("supports partial defaults without requiring every required component property", () => {
    expect(() => validateBuildingProperties("admin-defaults", "Icon", {}, { requireRequired: false })).not.toThrow();
    expect(() => validateBuildingProperties("admin-defaults", "Icon", {})).toThrow(BadRequestException);
  });
});
