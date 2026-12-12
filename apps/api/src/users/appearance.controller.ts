import { BadRequestException, Body, Controller, Get, Patch, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard.js";
import { AppearanceService, type AppearancePreferences } from "./appearance.service.js";

interface AppearanceRequest { user?: AuthenticatedUser }
function parseAppearance(value: unknown): AppearancePreferences {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadRequestException("Appearance preferences must be an object.");
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some(key => key !== "mode" && key !== "accentColor")) throw new BadRequestException("Appearance preferences contain an unsupported field.");
  if (body.mode !== "dark" && body.mode !== "light") throw new BadRequestException("mode must be dark or light.");
  if (typeof body.accentColor !== "string" || !/^#[0-9a-fA-F]{6}$/.test(body.accentColor)) throw new BadRequestException("accentColor must be a six-digit HEX color.");
  return { mode: body.mode, accentColor: body.accentColor.toLowerCase() };
}
@Controller("users/me/appearance")
@UseGuards(AuthGuard)
export class AppearanceController {
  constructor(private readonly appearance: AppearanceService) {}
  @Get()
  get(@Req() request: AppearanceRequest) {
    if (!request.user) throw new BadRequestException("Authenticated user context is missing.");
    return this.appearance.get(request.user.id);
  }
  @Patch()
  update(@Req() request: AppearanceRequest, @Body() body: unknown) {
    if (!request.user) throw new BadRequestException("Authenticated user context is missing.");
    return this.appearance.update(request.user.id, parseAppearance(body));
  }
}
