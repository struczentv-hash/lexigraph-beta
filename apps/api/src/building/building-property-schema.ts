import { BadRequestException } from "@nestjs/common";

export type BuildingPropertyType =
  | "String" | "Number" | "Boolean" | "Color" | "Enum" | "Array" | "Object"
  | "ImageReference" | "ActionReference" | "DataBindingReference" | "ComponentReference";

export type BuildingPropertyCondition = {
  property: string;
  operator: "equals" | "notEquals" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual" | "includes" | "truthy";
  value?: unknown;
};
export type BuildingPropertyDependency = {
  property: string;
  operator: BuildingPropertyCondition["operator"];
  value?: unknown;
};
export type BuildingPropertySchema = {
  schemaVersion: 1;
  type: BuildingPropertyType;
  group: "Content" | "Layout" | "Appearance" | "Behavior" | "Advanced";
  required?: boolean;
  defaultValue?: unknown;
  min?: number;
  max?: number;
  step?: number;
  units?: readonly string[];
  values?: readonly string[];
  maxLength?: number;
  readOnly?: boolean;
  systemManaged?: boolean;
  visibleWhen?: BuildingPropertyCondition;
  editableWhen?: BuildingPropertyCondition;
  dependsOn?: BuildingPropertyDependency;
};

const prop = (type: BuildingPropertyType, group: BuildingPropertySchema["group"], extra: Partial<BuildingPropertySchema> = {}): BuildingPropertySchema =>
  ({ schemaVersion: 1, type, group, ...extra });

const shared = {
  text: prop("String", "Content", { maxLength: 4000 }),
  label: prop("String", "Content", { maxLength: 200 }),
  background: prop("Color", "Appearance", { defaultValue: "#FFFFFF" }),
  color: prop("Color", "Appearance", { defaultValue: "#172238" }),
  padding: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%"], defaultValue: "0px" }),
  width: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%", "vw", "auto"], defaultValue: "auto" }),
  height: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%", "vh", "auto"], defaultValue: "auto" }),
  offsetX: prop("Number", "Layout", { min: -10000, max: 10000, step: 1, defaultValue: 0 }),
  offsetY: prop("Number", "Layout", { min: -10000, max: 10000, step: 1, defaultValue: 0 }),
  rotation: prop("Number", "Layout", { min: -360, max: 360, step: 1, defaultValue: 0 }),
  hidden: prop("Boolean", "Advanced", { defaultValue: false }),
  locked: prop("Boolean", "Advanced", { defaultValue: false, systemManaged: true }),
} satisfies Record<string, BuildingPropertySchema>;

const componentProperties: Record<string, Record<string, BuildingPropertySchema>> = {
  Section: { ...shared, minHeight: prop("String", "Layout", { units: ["px", "rem", "vh"], maxLength: 80 }) },
  Container: { ...shared, maxWidth: prop("String", "Layout", { units: ["px", "rem", "%"], maxLength: 80 }) },
  Column: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Row: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }), align: prop("Enum", "Layout", { values: ["start", "center", "end", "stretch"], defaultValue: "center" }) },
  Grid: { ...shared, columns: prop("Number", "Layout", { min: 1, max: 12, step: 1, defaultValue: 2 }), gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Stack: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Spacer: { height: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "vh"], defaultValue: "24px" }) },
  Text: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), fontSize: prop("String", "Appearance", { units: ["px", "rem"], maxLength: 40 }) },
  Heading: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), level: prop("Enum", "Content", { values: ["h1", "h2", "h3", "h4", "h5", "h6"], defaultValue: "h2" }), fontSize: prop("String", "Appearance", { units: ["px", "rem"], maxLength: 40 }) },
  Image: { ...shared, src: prop("ImageReference", "Content", { maxLength: 2048 }), alt: prop("String", "Content", { maxLength: 500, defaultValue: "" }), fit: prop("Enum", "Appearance", { values: ["contain", "cover", "fill"], defaultValue: "contain" }) },
  Icon: { ...shared, name: prop("String", "Content", { maxLength: 100, required: true }) },
  Divider: { ...shared, thickness: prop("Number", "Appearance", { min: 1, max: 12, step: 1, defaultValue: 1 }) },
  Badge: { ...shared, text: prop("String", "Content", { maxLength: 200, defaultValue: "" }), variant: prop("Enum", "Appearance", { values: ["neutral", "info", "success", "warning", "danger"], defaultValue: "neutral" }) },
  Link: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), targetSlug: prop("String", "Behavior", { maxLength: 80 }), openInNewTab: prop("Boolean", "Behavior", { defaultValue: false }) },
  Button: { ...shared, text: prop("String", "Content", { maxLength: 200, defaultValue: "Button" }), variant: prop("Enum", "Appearance", { values: ["primary", "secondary", "tertiary"], defaultValue: "primary" }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  Input: { ...shared, label: prop("String", "Content", { maxLength: 200 }), placeholder: prop("String", "Content", { maxLength: 300 }), required: prop("Boolean", "Behavior", { defaultValue: false }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  Select: { ...shared, label: prop("String", "Content", { maxLength: 200 }), placeholder: prop("String", "Content", { maxLength: 300 }), options: prop("Array", "Content", { defaultValue: [] }), required: prop("Boolean", "Behavior", { defaultValue: false }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  "Empty State": { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "Nothing here yet" }), description: prop("String", "Content", { maxLength: 2000 }) },
  "Error State": { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "Something went wrong" }), description: prop("String", "Content", { maxLength: 2000 }) },
};

export function listBuildingPropertySchemas(): Record<string, Record<string, BuildingPropertySchema>> {
  return Object.fromEntries(Object.entries(componentProperties).map(([type, schema]) =>
    [type, Object.fromEntries(Object.entries(schema).map(([key, value]) => [key, { ...value }]))]));
}

export function getBuildingPropertyDefaults(
  componentType: string,
  adminDefaults: Record<string, unknown> = {},
  reusableValues: Record<string, unknown> = {},
): Record<string, unknown> {
  const schema = getBuildingPropertySchema(componentType);
  const system = Object.fromEntries(Object.entries(schema)
    .filter(([, definition]) => definition.defaultValue !== undefined)
    .map(([key, definition]) => [key, definition.defaultValue]));
  return { ...system, ...adminDefaults, ...reusableValues };
}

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

export function getBuildingPropertyAvailability(
  componentType: string,
  values: Record<string, unknown>,
): { visible: string[]; editable: string[] } {
  const schema = getBuildingPropertySchema(componentType);
  const visible: string[] = [];
  const editable: string[] = [];
  for (const [key, definition] of Object.entries(schema)) {
    if (!definition.visibleWhen || evaluateBuildingPropertyCondition(values, definition.visibleWhen)) visible.push(key);
    if (!definition.readOnly && !definition.systemManaged
      && (!definition.editableWhen || evaluateBuildingPropertyCondition(values, definition.editableWhen))) editable.push(key);
  }
  return { visible, editable };
}

function validColor(value: unknown): boolean {
  return typeof value === "string" && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/.test(value);
}

function validUnit(value: string, units: readonly string[]): boolean {
  const normalized = value.trim();
  if (normalized === "auto") return true;
  return units.filter(unit => unit !== "auto").some(unit => {
    const escapedUnit = unit.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\function validUnit(value: string, units: readonly string[]): boolean {
  return units.some(unit => value.trim().endsWith(unit)) || /^(0|auto|none)$/.test(value.trim());
}");
    return new RegExp(`^-?(?:\\\\d+(?:\\\\.\\\\d+)?|\\\\.\\\\d+)${escapedUnit}import { BadRequestException } from "@nestjs/common";

export type BuildingPropertyType =
  | "String" | "Number" | "Boolean" | "Color" | "Enum" | "Array" | "Object"
  | "ImageReference" | "ActionReference" | "DataBindingReference" | "ComponentReference";

export type BuildingPropertyCondition = {
  property: string;
  operator: "equals" | "notEquals" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual" | "includes" | "truthy";
  value?: unknown;
};
export type BuildingPropertyDependency = {
  property: string;
  operator: BuildingPropertyCondition["operator"];
  value?: unknown;
};
export type BuildingPropertySchema = {
  schemaVersion: 1;
  type: BuildingPropertyType;
  group: "Content" | "Layout" | "Appearance" | "Behavior" | "Advanced";
  required?: boolean;
  defaultValue?: unknown;
  min?: number;
  max?: number;
  step?: number;
  units?: readonly string[];
  values?: readonly string[];
  maxLength?: number;
  readOnly?: boolean;
  systemManaged?: boolean;
  visibleWhen?: BuildingPropertyCondition;
  editableWhen?: BuildingPropertyCondition;
  dependsOn?: BuildingPropertyDependency;
};

const prop = (type: BuildingPropertyType, group: BuildingPropertySchema["group"], extra: Partial<BuildingPropertySchema> = {}): BuildingPropertySchema =>
  ({ schemaVersion: 1, type, group, ...extra });

const shared = {
  text: prop("String", "Content", { maxLength: 4000 }),
  label: prop("String", "Content", { maxLength: 200 }),
  background: prop("Color", "Appearance", { defaultValue: "#FFFFFF" }),
  color: prop("Color", "Appearance", { defaultValue: "#172238" }),
  padding: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%"], defaultValue: "0px" }),
  width: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%", "vw", "auto"], defaultValue: "auto" }),
  height: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "%", "vh", "auto"], defaultValue: "auto" }),
  offsetX: prop("Number", "Layout", { min: -10000, max: 10000, step: 1, defaultValue: 0 }),
  offsetY: prop("Number", "Layout", { min: -10000, max: 10000, step: 1, defaultValue: 0 }),
  rotation: prop("Number", "Layout", { min: -360, max: 360, step: 1, defaultValue: 0 }),
  hidden: prop("Boolean", "Advanced", { defaultValue: false }),
  locked: prop("Boolean", "Advanced", { defaultValue: false, systemManaged: true }),
} satisfies Record<string, BuildingPropertySchema>;

const componentProperties: Record<string, Record<string, BuildingPropertySchema>> = {
  Section: { ...shared, minHeight: prop("String", "Layout", { units: ["px", "rem", "vh"], maxLength: 80 }) },
  Container: { ...shared, maxWidth: prop("String", "Layout", { units: ["px", "rem", "%"], maxLength: 80 }) },
  Column: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Row: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }), align: prop("Enum", "Layout", { values: ["start", "center", "end", "stretch"], defaultValue: "center" }) },
  Grid: { ...shared, columns: prop("Number", "Layout", { min: 1, max: 12, step: 1, defaultValue: 2 }), gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Stack: { ...shared, gap: prop("String", "Layout", { units: ["px", "rem"], maxLength: 80 }) },
  Spacer: { height: prop("String", "Layout", { maxLength: 80, units: ["px", "rem", "vh"], defaultValue: "24px" }) },
  Text: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), fontSize: prop("String", "Appearance", { units: ["px", "rem"], maxLength: 40 }) },
  Heading: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), level: prop("Enum", "Content", { values: ["h1", "h2", "h3", "h4", "h5", "h6"], defaultValue: "h2" }), fontSize: prop("String", "Appearance", { units: ["px", "rem"], maxLength: 40 }) },
  Image: { ...shared, src: prop("ImageReference", "Content", { maxLength: 2048 }), alt: prop("String", "Content", { maxLength: 500, defaultValue: "" }), fit: prop("Enum", "Appearance", { values: ["contain", "cover", "fill"], defaultValue: "contain" }) },
  Icon: { ...shared, name: prop("String", "Content", { maxLength: 100, required: true }) },
  Divider: { ...shared, thickness: prop("Number", "Appearance", { min: 1, max: 12, step: 1, defaultValue: 1 }) },
  Badge: { ...shared, text: prop("String", "Content", { maxLength: 200, defaultValue: "" }), variant: prop("Enum", "Appearance", { values: ["neutral", "info", "success", "warning", "danger"], defaultValue: "neutral" }) },
  Link: { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "" }), targetSlug: prop("String", "Behavior", { maxLength: 80 }), openInNewTab: prop("Boolean", "Behavior", { defaultValue: false }) },
  Button: { ...shared, text: prop("String", "Content", { maxLength: 200, defaultValue: "Button" }), variant: prop("Enum", "Appearance", { values: ["primary", "secondary", "tertiary"], defaultValue: "primary" }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  Input: { ...shared, label: prop("String", "Content", { maxLength: 200 }), placeholder: prop("String", "Content", { maxLength: 300 }), required: prop("Boolean", "Behavior", { defaultValue: false }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  Select: { ...shared, label: prop("String", "Content", { maxLength: 200 }), placeholder: prop("String", "Content", { maxLength: 300 }), options: prop("Array", "Content", { defaultValue: [] }), required: prop("Boolean", "Behavior", { defaultValue: false }), disabled: prop("Boolean", "Behavior", { defaultValue: false }) },
  "Empty State": { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "Nothing here yet" }), description: prop("String", "Content", { maxLength: 2000 }) },
  "Error State": { ...shared, text: prop("String", "Content", { maxLength: 4000, defaultValue: "Something went wrong" }), description: prop("String", "Content", { maxLength: 2000 }) },
};

export function listBuildingPropertySchemas(): Record<string, Record<string, BuildingPropertySchema>> {
  return Object.fromEntries(Object.entries(componentProperties).map(([type, schema]) =>
    [type, Object.fromEntries(Object.entries(schema).map(([key, value]) => [key, { ...value }]))]));
}

export function getBuildingPropertyDefaults(
  componentType: string,
  adminDefaults: Record<string, unknown> = {},
  reusableValues: Record<string, unknown> = {},
): Record<string, unknown> {
  const schema = getBuildingPropertySchema(componentType);
  const system = Object.fromEntries(Object.entries(schema)
    .filter(([, definition]) => definition.defaultValue !== undefined)
    .map(([key, definition]) => [key, definition.defaultValue]));
  return { ...system, ...adminDefaults, ...reusableValues };
}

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

export function getBuildingPropertyAvailability(
  componentType: string,
  values: Record<string, unknown>,
): { visible: string[]; editable: string[] } {
  const schema = getBuildingPropertySchema(componentType);
  const visible: string[] = [];
  const editable: string[] = [];
  for (const [key, definition] of Object.entries(schema)) {
    if (!definition.visibleWhen || evaluateBuildingPropertyCondition(values, definition.visibleWhen)) visible.push(key);
    if (!definition.readOnly && !definition.systemManaged
      && (!definition.editableWhen || evaluateBuildingPropertyCondition(values, definition.editableWhen))) editable.push(key);
  }
  return { visible, editable };
}

function validColor(value: unknown): boolean {
  return typeof value === "string" && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/.test(value);
}

).test(normalized);
  });
}

export function getBuildingPropertySchema(componentType: string): Record<string, BuildingPropertySchema> {
  return componentProperties[componentType] ?? {};
}

export function validateBuildingProperties(componentId: string, componentType: string, props: Record<string, unknown>, options: { requireRequired?: boolean } = {}): void {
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
    if (definition.readOnly || definition.systemManaged) {
      throw new BadRequestException({
        code: "BUILDING_PROPERTY_READ_ONLY",
        message: `Property "${key}" on Component ${componentId} is system-managed.`,
        componentId,
        property: key,
      });
    }
    if (definition.dependsOn && !evaluateBuildingPropertyCondition(props, definition.dependsOn)) {
      throw new BadRequestException({ code: "BUILDING_PROPERTY_DEPENDENCY_CONFLICT", message: `Property "${key}" on Component ${componentId} conflicts with its declared dependency.`, componentId, property: key, dependsOn: definition.dependsOn.property });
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
    if (options.requireRequired !== false && definition.required && props[key] === undefined) {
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


