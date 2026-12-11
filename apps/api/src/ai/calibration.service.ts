import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class CalibrationService {
  constructor(private readonly prisma: PrismaService) {}

  private assertAccess(actor: AuthenticatedUser, ownerId: string): void {
    if (actor.role !== "ADMIN" && actor.id !== ownerId) {
      throw new ForbiddenException("You do not have access to this user's calibration examples.");
    }
  }

  private async getOwned(actor: AuthenticatedUser, id: string) {
    const example = await this.prisma.calibrationExample.findUnique({ where: { id } });
    if (!example) throw new NotFoundException("CalibrationExample not found.");
    this.assertAccess(actor, example.userId);
    return example;
  }

  async create(actor: AuthenticatedUser, input: {
    userId?: string;
    leftItem: string;
    rightItem: string;
    score: number;
    round?: number | null;
    notes?: string | null;
  }) {
    const userId = input.userId ?? actor.id;
    this.assertAccess(actor, userId);
    this.validateScore(input.score);
    this.validateRound(input.round);
    return this.prisma.calibrationExample.create({
      data: {
        userId,
        leftItem: input.leftItem,
        rightItem: input.rightItem,
        score: input.score,
        round: input.round ?? null,
        notes: input.notes ?? null,
      },
    });
  }

  async list(actor: AuthenticatedUser, requestedUserId?: string) {
    if (requestedUserId) this.assertAccess(actor, requestedUserId);
    const userId = actor.role === "ADMIN" ? requestedUserId : actor.id;
    return this.prisma.calibrationExample.findMany({
      where: userId ? { userId } : {},
      orderBy: [{ round: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
  }

  async get(actor: AuthenticatedUser, id: string) {
    return this.getOwned(actor, id);
  }

  async update(actor: AuthenticatedUser, id: string, data: {
    leftItem?: string;
    rightItem?: string;
    score?: number;
    round?: number | null;
    notes?: string | null;
  }) {
    const existing = await this.getOwned(actor, id);
    if (data.score !== undefined) this.validateScore(data.score);
    if (data.round !== undefined) this.validateRound(data.round);
    return this.prisma.calibrationExample.update({
      where: { id: existing.id },
      data,
    });
  }

  async delete(actor: AuthenticatedUser, id: string) {
    const existing = await this.getOwned(actor, id);
    await this.prisma.calibrationExample.delete({ where: { id: existing.id } });
    return { success: true };
  }

  private validateScore(score: number): void {
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      throw new BadRequestException("score must be an integer from 0 to 100.");
    }
  }

  private validateRound(round: number | null | undefined): void {
    if (round !== undefined && round !== null && (!Number.isInteger(round) || round < 1)) {
      throw new BadRequestException("round must be a positive integer or null.");
    }
  }
}
