import { SetMetadata } from "@nestjs/common";

export type AccountRole = "ADMIN" | "USER";
export const REQUIRED_ROLES_KEY = "lexigraph:required-roles";

export const Roles = (...roles: AccountRole[]) =>
  SetMetadata(REQUIRED_ROLES_KEY, roles);
