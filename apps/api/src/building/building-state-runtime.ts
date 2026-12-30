import { evaluateBuildingPropertyCondition, type BuildingPropertyCondition } from "./building-property-schema.js";

export type BuiltInComponentState = "Normal" | "Hover" | "Loading" | "Disabled" | "Error";
export type CustomComponentStateDefinition = {
  id: string;
  name: string;
  condition: BuildingPropertyCondition;
};
export type ComponentStateInputs = {
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  hover?: boolean;
  properties: Record<string, unknown>;
  customDefinitions?: CustomComponentStateDefinition[];
};
export type ComponentStateResolution = {
  state: BuiltInComponentState | { kind: "custom"; id: string; name: string };
  diagnostics: string[];
};

export function resolveComponentState(inputs: ComponentStateInputs): ComponentStateResolution {
  if (inputs.loading) return { state: "Loading", diagnostics: [] };
  if (inputs.error) return { state: "Error", diagnostics: [] };
  if (inputs.disabled) return { state: "Disabled", diagnostics: [] };
  if (inputs.hover) return { state: "Hover", diagnostics: [] };

  const matches = (inputs.customDefinitions ?? []).filter(definition =>
    evaluateBuildingPropertyCondition(inputs.properties, definition.condition),
  );
  if (matches.length === 1) {
    return { state: { kind: "custom", id: matches[0].id, name: matches[0].name }, diagnostics: [] };
  }
  if (matches.length > 1) {
    return {
      state: "Normal",
      diagnostics: [`Ambiguous Custom States: ${matches.map(item => item.id).join(", ")}`],
    };
  }
  return { state: "Normal", diagnostics: [] };
}
