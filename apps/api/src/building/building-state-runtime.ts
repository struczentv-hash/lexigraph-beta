import { BadRequestException } from "@nestjs/common";
import { evaluateBuildingPropertyCondition, getBuildingPropertySchema, validateBuildingProperties, type BuildingPropertyCondition } from "./building-property-schema.js";

export type BuiltInComponentState = "Normal" | "Hover" | "Loading" | "Disabled" | "Error";
export type CustomComponentStateDefinition = {
  id: string;
  name: string;
  condition: BuildingPropertyCondition;
  values?: Record<string, unknown>;
  sourceDefinitionId?: string;
  sourceVersion?: number;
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

export type ComponentStateConfig = {
  builtIn?: Partial<Record<BuiltInComponentState, Record<string, unknown>>>;
  custom?: Array<{ id: string; name: string; condition: BuildingPropertyCondition; values?: Record<string, unknown>; sourceDefinitionId?: string; sourceVersion?: number }>;
};

export function validateComponentStateConfig(componentId: string, componentType: string, config: unknown): asserts config is ComponentStateConfig {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `State configuration for Component ${componentId} must be an object.`, componentId });
  }
  const candidate = config as Record<string, unknown>;
  const allowedKeys = new Set(["builtIn", "custom"]);
  if (Object.keys(candidate).some(key => !allowedKeys.has(key))) {
    throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Component ${componentId} contains an unsupported State configuration field.`, componentId });
  }
  const builtInNames = new Set<BuiltInComponentState>(["Normal", "Hover", "Loading", "Disabled", "Error"]);
  if (candidate.builtIn !== undefined) {
    if (!candidate.builtIn || typeof candidate.builtIn !== "object" || Array.isArray(candidate.builtIn)) {
      throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Built-in States for Component ${componentId} must be an object.`, componentId });
    }
    for (const [state, values] of Object.entries(candidate.builtIn as Record<string, unknown>)) {
      if (!builtInNames.has(state as BuiltInComponentState) || !values || typeof values !== "object" || Array.isArray(values)) {
        throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Component ${componentId} has an invalid built-in State entry.`, componentId, state });
      }
      validateBuildingProperties(componentId, componentType, values as Record<string, unknown>, { requireRequired: false });
    }
  }
  if (candidate.custom !== undefined) {
    if (!Array.isArray(candidate.custom)) {
      throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Custom States for Component ${componentId} must be an array.`, componentId });
    }
    const ids = new Set<string>();
    for (const item of candidate.custom) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Component ${componentId} has an invalid Custom State.`, componentId });
      }
      const definition = item as Record<string, unknown>;
      const condition = definition.condition as Record<string, unknown> | undefined;
      const operators = new Set(["equals", "notEquals", "greaterThan", "greaterThanOrEqual", "lessThan", "lessThanOrEqual", "includes", "truthy"]);
      const conditionKeys = new Set(["property", "operator", "value"]);
      const schema = getBuildingPropertySchema(componentType);
      const propertySchema = typeof condition?.property === "string" ? schema[condition.property] : undefined;
      const numericOperator = ["greaterThan", "greaterThanOrEqual", "lessThan", "lessThanOrEqual"].includes(String(condition?.operator));
      if (typeof definition.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(definition.id) || ids.has(definition.id)
        || typeof definition.name !== "string" || !definition.name.trim() || definition.name.length > 80
        || !condition || Object.keys(condition).some(key => !conditionKeys.has(key))
        || typeof condition.property !== "string" || !condition.property.trim() || !propertySchema
        || typeof condition.operator !== "string" || !operators.has(condition.operator)
        || (numericOperator && propertySchema.type !== "Number")
        || (condition.operator === "includes" && propertySchema.type !== "Array")) {
        throw new BadRequestException("Component " + componentId + " has an invalid Custom State condition.");
      }
      ids.add(definition.id);
      if (definition.values !== undefined) {
        if (!definition.values || typeof definition.values !== "object" || Array.isArray(definition.values)) {
          throw new BadRequestException({ code: "BUILDING_STATE_CONFIG_INVALID", message: `Custom State values for Component ${componentId} must be an object.`, componentId, stateId: definition.id });
        }
        validateBuildingProperties(componentId, componentType, definition.values as Record<string, unknown>, { requireRequired: false });
      }
    }
  }
}


export function resolveComponentStateProperties(baseProperties: Record<string, unknown>, config: ComponentStateConfig | undefined, resolution: ComponentStateResolution): Record<string, unknown> {
  if (!config) return { ...baseProperties };
  let overrides: Record<string, unknown> | undefined;
  if (typeof resolution.state === "object") {
    const customState = resolution.state as { kind: "custom"; id: string; name: string };
    overrides = config.custom?.find(item => item.id === customState.id)?.values;
  } else {
    overrides = config.builtIn?.[resolution.state];
  }
  return { ...baseProperties, ...(overrides ?? {}) };
}
