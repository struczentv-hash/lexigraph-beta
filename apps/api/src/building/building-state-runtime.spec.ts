import { describe, expect, it } from "vitest";
import { resolveComponentState, validateComponentStateConfig } from "./building-state-runtime.js";

describe("Unified Component State runtime", () => {
  it("uses the fixed built-in precedence", () => {
    expect(resolveComponentState({ loading: true, error: true, disabled: true, hover: true, properties: {} }).state).toBe("Loading");
    expect(resolveComponentState({ error: true, disabled: true, hover: true, properties: {} }).state).toBe("Error");
    expect(resolveComponentState({ disabled: true, hover: true, properties: {} }).state).toBe("Disabled");
    expect(resolveComponentState({ hover: true, properties: {} }).state).toBe("Hover");
  });

  it("activates exactly one matching Custom State", () => {
    const result = resolveComponentState({
      properties: { count: 4 },
      customDefinitions: [{ id: "custom-1", name: "Large", condition: { property: "count", operator: "greaterThan", value: 3 } }],
    });
    expect(result.state).toEqual({ kind: "custom", id: "custom-1", name: "Large" });
    expect(result.diagnostics).toEqual([]);
  });

  it("resolves multiple matching Custom States to Normal with diagnostics", () => {
    const result = resolveComponentState({
      properties: { enabled: true },
      customDefinitions: [
        { id: "a", name: "A", condition: { property: "enabled", operator: "truthy" } },
        { id: "b", name: "B", condition: { property: "enabled", operator: "equals", value: true } },
      ],
    });
    expect(result.state).toBe("Normal");
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not carry a prior state when no condition matches", () => {
    expect(resolveComponentState({ properties: { count: 0 }, customDefinitions: [
      { id: "a", name: "A", condition: { property: "count", operator: "greaterThan", value: 1 } },
    ] }).state).toBe("Normal");
  });
});

describe("Persisted Component State configuration", () => {
  it("accepts supported built-in and typed Custom State definitions", () => {
    expect(() => validateComponentStateConfig("button-1", "Button", {
      builtIn: { Loading: { text: "Loading…" }, Disabled: { color: "#999999" } },
      custom: [{ id: "custom-1", name: "Expanded", condition: { property: "expanded", operator: "truthy" }, values: { background: "#ffffff" } }],
    })).not.toThrow();
  });

  it("rejects Custom State conditions that reference unknown or incompatible Properties", () => {
    expect(() => validateComponentStateConfig("button-1", "Button", {
      custom: [{ id: "unknown", name: "Unknown", condition: { property: "notAProperty", operator: "truthy" } }],
    })).toThrow();
    expect(() => validateComponentStateConfig("button-1", "Button", {
      custom: [{ id: "numeric", name: "Numeric", condition: { property: "text", operator: "greaterThan", value: 2 } }],
    })).toThrow();
  });
  it("rejects unknown built-in States and malformed custom conditions", () => {
    expect(() => validateComponentStateConfig("button-1", "Button", { builtIn: { Active: { text: "Active" } } }))
      .toThrow();
    expect(() => validateComponentStateConfig("button-1", "Button", { custom: [{ id: "x", name: "Bad", condition: { property: "x", operator: "execute" } }] }))
      .toThrow();
  });
});
