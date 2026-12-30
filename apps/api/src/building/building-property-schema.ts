import { BadRequestException } from "@nestjs/common";

export type BuildingPropertyType =
  | "String" | "Number" | "Boolean" | "Color" | "Enum" | "Array" | "Object"
  | "ImageReference" | "ActionReference" | "DataBindingReference" | "ComponentReference";

export type BuildingPropertySchema = {
  type: BuildingPropertyType;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  units?: readonly string[];
  values?: readonly string[];
  maxLength?: number;
  readOnly?: boolean;
};

const shared = {
  text: { type: "String", maxLength: 4000 },
  label: { type: "String", maxLength: 200 },
  background: { type: "Color" },
  color: { type: "Color" },
  padding: { type: "String", maxLength: 80, units: ["px", "rem", "%"] },
} satisfies Record<string, BuildingPropertySchema>;

const componentProperties: Record<string, Record<string, BuildingPropertySchema>> = {
  Section: { ...shared },
  Container: { ...shared },
  Column: { ...shared },
  Row: { ...shared },
  Grid: { ...shared, columns: { type: "Number", min: 1, max: 12, step: 1 } },
  Stack: { ...shared },
  Spacer: { height: { type: "String", maxLength: 80, units: ["px", "rem", "vh"] } },
  Text: { ...shared },
  Heading: { ...shared },
  Image: { ...shared, src: { type: "ImageReference", maxLength: 2048 }, alt: { type: "String", maxLength: 500 } },
  Icon: { ...shared, name: { type: "String", maxLength: 100 } },
  Divider: { ...shared },
  Badge: { ...shared },
  Link: { ...shared, targetSlug: { type: "String", maxLength: 80 } },
  Button: { ...shared },
  Input: { ...shared, placeholder: { type: "String", maxLength: 300 } },
  Select: { ...shared, placeholder: { type: "String", maxLength: 300 } },
  "Empty State": { ...shared },
  "Error State": { ...shared },
};

function validColor(value: unknown): boolean {
  return typeof value === "string" && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/.test(value);
}

function validUnit(value: string, units: readonly string[]): boolean {
  return units.some(unit => value.trim().endsWith(unit)) || /^(0|auto|none)$/.test(value.trim());
}

export function getBuildingPropertySchema(componentType: string): Record<string, BuildingPropertySchema> {
  return componentProperties[componentType] ?? {};
}

export function validateBuildingProperties(componentId: string, componentType: string, props: Record<string, unknown>): void {
  const schema = getBuildingPropertySchema(componentType);
  for (const [key, value] of Object.entries(props)) {
    const definition = schema[key];
    if (value === "" && definition && !definition.required) continue;
    if (!definition) {
      throw new BadRequestException({
        code: "BUILDING_PROPERTY_UNKNOWN",
        message: `Component ${componentId} has unsupported Property "${key}".`,
        componentId,
        property: key,
      });
    }
    if (definition.readOnly) {
      throw new BadRequestException({
        code: "BUILDING_PROPERTY_READ_ONLY",
        message: `Property "${key}" on Component ${componentId} is system-managed.`,
        componentId,
        property: key,
      });
    }
    let valid = true;
    switch (definition.type) {
      case "String":
      case "ImageReference":
      case "ActionReference":
      case "DataBindingReference":
      case "ComponentReference":
        valid = typeof value === "string" && (!definition.maxLength || value.length <= definition.maxLength);
        break;
      case "Color":
        valid = validColor(value);
        break;
      case "Number":
        valid = typeof value === "number" && Number.isFinite(value)
          && (definition.min === undefined || value >= definition.min)
          && (definition.max === undefined || value <= definition.max)
          && (definition.step === undefined || Number.isInteger((value - (definition.min ?? 0)) / definition.step));
        break;
      case "Boolean":
        valid = typeof value === "boolean";
        break;
      case "Enum":
        valid = typeof value === "string" && !!definition.values?.includes(value);
        break;
      case "Array":
        valid = Array.isArray(value);
        break;
      case "Object":
        valid = typeof value === "object" && value !== null && !Array.isArray(value);
        break;
    }
    if (valid && definition.units && typeof value === "string") valid = validUnit(value, definition.units);
    if (!valid) {
      throw new BadRequestException({
        code: "BUILDING_PROPERTY_INVALID",
        message: `Property "${key}" on Component ${componentId} has an invalid value for type ${definition.type}.`,
        componentId,
        property: key,
        expectedType: definition.type,
      });
    }
  }
  for (const [key, definition] of Object.entries(schema)) {
    if (definition.required && props[key] === undefined) {
      throw new BadRequestException({
        code: "BUILDING_PROPERTY_REQUIRED",
        message: `Component ${componentId} requires Property "${key}".`,
        componentId,
        property: key,
      });
    }
  }
}

export type BuildingBreakpoint = "desktop" | "tablet" | "mobile";
export type ResponsiveProperty<T> = { desktop: T; tablet?: T; mobile?: T };
export function resolveResponsiveProperty<T>(values: ResponsiveProperty<T>, breakpoint: BuildingBreakpoint): T {
  if (breakpoint === "desktop") return values.desktop;
  if (breakpoint === "tablet") return values.tablet ?? values.desktop;
  return values.mobile ?? values.tablet ?? values.desktop;
}

export type BuildingPropertyCondition = {
  property: string;
  operator: "equals" | "notEquals" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual" | "includes" | "truthy";
  value?: unknown;
};
export function evaluateBuildingPropertyCondition(
  values: Record<string, unknown>,
  condition: BuildingPropertyCondition,
): boolean {
  const actual = values[condition.property];
  switch (condition.operator) {
    case "equals": return actual === condition.value;
    case "notEquals": return actual !== condition.value;
    case "greaterThan": return typeof actual === "number" && typeof condition.value === "number" && actual > condition.value;
    case "greaterThanOrEqual": return typeof actual === "number" && typeof condition.value === "number" && actual >= condition.value;
    case "lessThan": return typeof actual === "number" && typeof condition.value === "number" && actual < condition.value;
    case "lessThanOrEqual": return typeof actual === "number" && typeof condition.value === "number" && actual <= condition.value;
    case "includes": return Array.isArray(actual) && actual.includes(condition.value);
    case "truthy": return Boolean(actual);
  }
}
