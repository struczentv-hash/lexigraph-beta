import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { UsersService } from "./users.service.js";

function requestBody(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Request body must be an object.");
  }
  return value as Record<string, unknown>;
}

function requiredString(value: unknown, field: string, maxLength = 128): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maxLength) {
    throw new BadRequestException(`${field} is invalid.`);
  }
  return value;
}

function parseLimit(value: string | undefined): number {
  if (value === undefined) return 50;
  if (!/^\d+$/.test(value)) {
    throw new BadRequestException("limit must be an integer between 1 and 100.");
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 100) {
    throw new BadRequestException("limit must be an integer between 1 and 100.");
  }
  return parsed;
}

@Controller("users")
@UseGuards(AuthGuard, RolesGuard)
@Roles("ADMIN")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  create(@Body() rawBody: unknown) {
    const body = requestBody(rawBody);
    if (body.role !== undefined) {
      throw new BadRequestException("Account role is assigned by the server.");
    }
    const username = requiredString(body.username, "username", 1024).trim();
    const password = requiredString(body.password, "password");
    return this.users.createUser(username, password);
  }

  @Get()
  list(@Query("limit") limit?: string, @Query("cursor") cursor?: string) {
    if (cursor !== undefined && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cursor)) {
      throw new BadRequestException("cursor is invalid.");
    }
    return this.users.listUsers(parseLimit(limit), cursor);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.users.getUser(id);
  }

  @Patch(":id/password")
  resetPassword(@Param("id") id: string, @Body() rawBody: unknown) {
    const body = requestBody(rawBody);
    const newPassword = requiredString(body.newPassword, "newPassword");
    return this.users.resetUserPassword(id, newPassword);
  }
}
