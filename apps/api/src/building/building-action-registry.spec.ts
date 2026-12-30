import { describe, expect, it } from "vitest";
import { listApprovedBuildingDataBindings, listBuildingActions, resolvePageDataBinding, validateBuildingAction, validateBuildingDataBinding } from "./building-action-registry.js";

describe("Typed Building Action Registry", () => {
  it("exposes only role-approved registered Actions", () => {
    expect(listBuildingActions("USER").map(action => action.id)).toEqual(["A001"]);
    expect(listBuildingActions("ADMIN").map(action => action.key)).toContain("NAVIGATE_TO_PUBLISHED_PAGE");
  });

  it("validates navigation inputs and rejects unknown Actions", () => {
    expect(validateBuildingAction("A001", "USER", { slug: "about-us" }).input).toEqual({ slug: "about-us" });
    expect(() => validateBuildingAction("A001", "USER", { slug: "bad slug" })).toThrow();
    expect(() => validateBuildingAction("A999", "ADMIN", {})).toThrow();
  });
});

describe("Approved Page Data Bindings", () => {
  it("exposes only the explicit read-only Page context allowlist", () => {
    expect(listApprovedBuildingDataBindings().map(binding => binding.id)).toEqual(["D001", "D002"]);
    expect(resolvePageDataBinding("D001", { title: "About", slug: "about" })).toBe("About");
    expect(resolvePageDataBinding("D002", { title: "About", slug: "about" })).toBe("about");
    expect(() => resolvePageDataBinding("D999", { title: "About", slug: "about" })).toThrow();
    expect(validateBuildingDataBinding("D001", "String", "ADMIN").id).toBe("D001");
    expect(() => validateBuildingDataBinding("D001", "Color", "ADMIN")).toThrow(/incompatible/);
    expect(() => validateBuildingDataBinding("D999", "String", "ADMIN")).toThrow();
  });
});
