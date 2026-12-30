import { BadRequestException, ForbiddenException } from "@nestjs/common";

export type BuildingRole = "ADMIN" | "USER";
export type BuildingActionDefinition = {
  id: string;
  key: string;
  version: number;
  roles: readonly BuildingRole[];
  sideEffect: "NONE" | "NAVIGATION" | "MUTATION";
  preview: "SIMULATE" | "DISABLE" | "READ_ONLY";
  validate(input: unknown): Record<string, unknown>;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const navigateToPage: BuildingActionDefinition = {
  id: "A001",
  key: "NAVIGATE_TO_PUBLISHED_PAGE",
  version: 1,
  roles: ["ADMIN", "USER"],
  sideEffect: "NAVIGATION",
  preview: "SIMULATE",
  validate(input) {
    if (!record(input) || Object.keys(input).some(key => key !== "slug")
      || typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(input.slug) || input.slug.length > 80) {
      throw new BadRequestException({ code: "BUILDING_ACTION_INPUT_INVALID", message: "A001 requires one valid published Page slug.", actionId: "A001" });
    }
    return { slug: input.slug };
  },
};

const registry = new Map<string, BuildingActionDefinition>([[navigateToPage.id, navigateToPage]]);

export function listBuildingActions(role: BuildingRole): Array<Omit<BuildingActionDefinition, "validate">> {
  return [...registry.values()]
    .filter(action => action.roles.includes(role))
    .map(({ validate: _validate, ...definition }) => definition);
}

export function validateBuildingAction(actionId: string, role: BuildingRole, input: unknown): {
  definition: Omit<BuildingActionDefinition, "validate">;
  input: Record<string, unknown>;
} {
  const action = registry.get(actionId);
  if (!action) throw new BadRequestException({ code: "BUILDING_ACTION_UNKNOWN", message: "Action is not registered.", actionId });
  if (!action.roles.includes(role)) throw new ForbiddenException("Role is not permitted to use this Action.");
  const validated = action.validate(input);
  const { validate: _validate, ...definition } = action;
  return { definition, input: validated };
}

export type ApprovedBuildingDataBinding =
  | { id: "D001"; key: "PAGE_TITLE"; type: "String" }
  | { id: "D002"; key: "PAGE_SLUG"; type: "String" };

const dataBindings: ApprovedBuildingDataBinding[] = [
  { id: "D001", key: "PAGE_TITLE", type: "String" },
  { id: "D002", key: "PAGE_SLUG", type: "String" },
];

export function listApprovedBuildingDataBindings(): ApprovedBuildingDataBinding[] {
  return dataBindings.map(binding => ({ ...binding }));
}

export function validateBuildingDataBinding(bindingId: string, propertyType: string, role: BuildingRole): ApprovedBuildingDataBinding {
  const binding = dataBindings.find(item => item.id === bindingId);
  if (!binding) throw new BadRequestException({ code: "BUILDING_BINDING_UNKNOWN", message: "Data Binding is not approved.", bindingId });
  if (!role) throw new ForbiddenException("A role is required to resolve a Data Binding.");
  if (binding.type !== propertyType && propertyType !== "DataBindingReference") {
    throw new BadRequestException({ code: "BUILDING_BINDING_TYPE_MISMATCH", message: `Data Binding ${bindingId} outputs ${binding.type}, incompatible with Property type ${propertyType}.`, bindingId, expectedType: binding.type, propertyType });
  }
  return { ...binding };
}

export function resolvePageDataBinding(bindingId: string, page: { title: string; slug: string }): string {
  switch (bindingId) {
    case "D001": return page.title;
    case "D002": return page.slug;
    default: throw new BadRequestException({ code: "BUILDING_BINDING_UNKNOWN", message: "Data Binding is not approved.", bindingId });
  }
}
