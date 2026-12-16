import { BadRequestException, Body, Controller, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { AccountLifecycleService } from "./account-lifecycle.service.js";
interface RequestWithUser { user?: AuthenticatedUser; }
function currentUser(req: RequestWithUser) { if (!req.user) throw new BadRequestException("Authenticated user context is missing."); return req.user; }
function bodyObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Request body must be an object.");
  return value as Record<string, unknown>;
}
@Controller("account-lifecycle")
@UseGuards(AuthGuard, RolesGuard)
export class AccountLifecycleController {
  constructor(private readonly lifecycle: AccountLifecycleService) {}
  @Post("me/deletion") @Roles("USER")
  requestOwnDeletion(@Req() req: RequestWithUser) { return this.lifecycle.requestOwnDeletion(currentUser(req)); }
  @Post("admin/users/:userId/recovery-requests") @Roles("ADMIN")
  createRecoveryRequest(@Req() req: RequestWithUser, @Param("userId") userId: string, @Body() rawBody: unknown) {
    const body = bodyObject(rawBody);
    if (typeof body.reason !== "string") throw new BadRequestException("reason is required.");
    return this.lifecycle.createRecoveryRequest(currentUser(req), userId, body.reason);
  }
  @Post("admin/recovery-requests/:requestId/approve") @Roles("ADMIN")
  approve(@Req() req: RequestWithUser, @Param("requestId") id: string) { return this.lifecycle.decideRecoveryRequest(currentUser(req), id, "APPROVED"); }
  @Post("admin/recovery-requests/:requestId/reject") @Roles("ADMIN")
  reject(@Req() req: RequestWithUser, @Param("requestId") id: string) { return this.lifecycle.decideRecoveryRequest(currentUser(req), id, "REJECTED"); }
}
