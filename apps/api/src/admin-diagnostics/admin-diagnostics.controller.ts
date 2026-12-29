import { BadRequestException, Body, Controller, Get, Post, Put, Req, TooManyRequestsException, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { AdminDiagnosticsService } from "./admin-diagnostics.service.js";

interface RequestWithUser { user?: AuthenticatedUser }
type PublicRequest = { ip?: string; socket?: { remoteAddress?: string } };
const ipAttempts = new Map<string, { count: number; startedAt: number }>();
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_LIMIT = 30;
function enforceIpLimit(request: PublicRequest) {
  const ip = request.ip || request.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const current = ipAttempts.get(ip);
  if (!current || now - current.startedAt >= IP_WINDOW_MS) {
    ipAttempts.set(ip, { count: 1, startedAt: now });
  } else {
    if (current.count >= IP_LIMIT) throw new TooManyRequestsException("Verification temporarily unavailable.");
    current.count += 1;
  }
  if (ipAttempts.size > 10000) {
    for (const [key, value] of ipAttempts) if (now - value.startedAt >= IP_WINDOW_MS) ipAttempts.delete(key);
  }
}
function currentUser(request: RequestWithUser): AuthenticatedUser {
  if (!request.user) throw new BadRequestException("Authenticated user context is missing.");
  return request.user;
}

@Controller("admin-diagnostic")
export class PublicAdminDiagnosticsController {
  constructor(private readonly diagnostics: AdminDiagnosticsService) {}
  @Post("verify-pin")
  verifyPin(@Req() request: PublicRequest, @Body() body: Record<string, unknown>) {
    enforceIpLimit(request);
    return this.diagnostics.verifyPin(body?.pin);
  }
  @Get("public-settings")
  publicSettings() {
    return this.diagnostics.publicIcon();
  }
}

@Controller("admin-diagnostic/admin")
@UseGuards(AuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminDiagnosticsController {
  constructor(private readonly diagnostics: AdminDiagnosticsService) {}
  @Get("settings")
  settings() {
    return this.diagnostics.getAdminSettings();
  }
  @Put("pin")
  setPin(@Req() request: RequestWithUser, @Body() body: Record<string, unknown>) {
    return this.diagnostics.setPin(currentUser(request).id, body?.pin);
  }
  @Put("icon")
  setIcon(@Req() request: RequestWithUser, @Body() body: Record<string, unknown>) {
    if (typeof body?.assetId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.assetId)) {
      throw new BadRequestException("assetId must be a valid UUID.");
    }
    return this.diagnostics.setIcon(currentUser(request).id, body.assetId);
  }
}
