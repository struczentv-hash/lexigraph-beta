import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class ChangeHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: AuthenticatedUser, options: { userId?: string; cursor?: string; limit?: number }) {
    const { userId, cursor } = options;
    const limit = options.limit ?? 50;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException("limit must be an integer from 1 to 100.");
    }
    if (cursor && !UUID.test(cursor)) throw new BadRequestException("cursor must be a UUID.");
    if (userId && !UUID.test(userId)) throw new BadRequestException("userId must be a UUID.");
    if (actor.role !== "ADMIN" && userId && userId !== actor.id) {
      throw new ForbiddenException("USER accounts may only view their own change history.");
    }

    const ownerFilter = actor.role === "ADMIN" ? userId : actor.id;
    const rows = await this.prisma.changeHistory.findMany({
      where: ownerFilter ? { userId: ownerFilter } : {},
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { user: { select: { username: true } } },
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    return {
      items,
      nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    };
  }
}
