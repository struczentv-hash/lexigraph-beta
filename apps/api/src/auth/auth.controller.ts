import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Patch,
  Req,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { AuthGuard, AuthenticatedUser } from "./auth.guard.js";
import { AdminBootstrapService } from "./admin-bootstrap.service.js";

interface AuthRequest {
  user?: AuthenticatedUser;
}

function requiredString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maxLength) {
    throw new BadRequestException(`${field} is invalid.`);
  }
  return value;
}

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly adminBootstrap: AdminBootstrapService,
  ) {}

  @Get("setup-status")
  setupStatus() {
    return this.adminBootstrap.getSetupStatus();
  }

  @Post("bootstrap-admin")
  @HttpCode(201)
  bootstrapAdmin(@Body() body: Record<string, unknown>) {
    const username = requiredString(
      typeof body?.username === "string" ? body.username.trim() : body?.username,
      "username",
      128,
    );
    const password = requiredString(body?.password, "password", 128);
    return this.adminBootstrap.createInitialAdmin(username, password);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body() body: Record<string, unknown>) {
    const username = requiredString(
      typeof body?.username === "string" ? body.username.trim() : body?.username,
      "username",
      128,
    );
    const password = requiredString(body?.password, "password", 128);
    return this.auth.login(username, password);
  }

  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() body: Record<string, unknown>) {
    const token = requiredString(body?.refreshToken, "refreshToken", 256);
    return this.auth.refresh(token);
  }

  @Post("logout")
  @HttpCode(200)
  logout(@Body() body: Record<string, unknown>) {
    const token = requiredString(body?.refreshToken, "refreshToken", 256);
    return this.auth.logout(token);
  }

  @Patch("me/password")
  @UseGuards(AuthGuard)
  changeOwnPassword(@Req() request: AuthRequest, @Body() body: Record<string, unknown>) {
    if (!request.user) {
      throw new BadRequestException("Authenticated user context is missing.");
    }
    const currentPassword = requiredString(body?.currentPassword, "currentPassword", 128);
    const newPassword = requiredString(body?.newPassword, "newPassword", 128);
    return this.auth.changeOwnPassword(request.user.id, currentPassword, newPassword);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Req() request: AuthRequest): AuthenticatedUser {
    if (!request.user) {
      throw new BadRequestException("Authenticated user context is missing.");
    }
    return request.user;
  }
}
