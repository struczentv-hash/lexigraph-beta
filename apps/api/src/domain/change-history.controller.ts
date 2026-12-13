import { BadRequestException, Controller, Get, Query, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { ChangeHistoryService } from "./change-history.service.js";

interface AuthenticatedRequest { user: AuthenticatedUser }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Controller("change-history")
@UseGuards(AuthGuard, RolesGuard)
export class ChangeHistoryController {
  constructor(private readonly history: ChangeHistoryService) {}

  @Get()
  list(
    @Req() req: AuthenticatedRequest,
    @Query("userId") userId?: string,
    @Query("cursor") cursor?: string,
    @Query("limit") rawLimit?: string,
  ) {
    if (userId && !UUID.test(userId)) throw new BadRequestException("userId must be a UUID.");
    if (cursor && !UUID.test(cursor)) throw new BadRequestException("cursor must be a UUID.");
    const limit = rawLimit === undefined ? 50 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException("limit must be an integer from 1 to 100.");
    }
    return this.history.list(req.user, { userId, cursor, limit });
  }
}
