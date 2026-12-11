import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class CalibrationService {
  constructor(private readonly prisma: PrismaService) {}
  private assertAdmin(actor: AuthenticatedUser): void {
    if (actor.role !== "ADMIN") throw new ForbiddenException("Only ADMIN may manage shared calibration examples.");
  }
  async create(actor: AuthenticatedUser, input: { leftItem: string; rightItem: string; score: number; round?: number | null; notes?: string | null; }) {
    this.assertAdmin(actor); this.validatePair(input.leftItem, input.rightItem); this.validateScore(input.score); this.validateRound(input.round);
    return this.prisma.calibrationExample.create({ data: { leftItem: input.leftItem, rightItem: input.rightItem, score: input.score, round: input.round ?? null, notes: input.notes ?? null } });
  }
  async list() {
    return this.prisma.calibrationExample.findMany({ orderBy: [{ round: "asc" }, { createdAt: "asc" }, { id: "asc" }] });
  }
  async get(id: string) {
    const example = await this.prisma.calibrationExample.findUnique({ where: { id } });
    if (!example) throw new NotFoundException("CalibrationExample not found.");
    return example;
  }
  async update(actor: AuthenticatedUser, id: string, data: { leftItem?: string; rightItem?: string; score?: number; round?: number | null; notes?: string | null; }) {
    this.assertAdmin(actor); const existing = await this.get(id);
    this.validatePair(data.leftItem ?? existing.leftItem, data.rightItem ?? existing.rightItem);
    if (data.score !== undefined) this.validateScore(data.score);
    if (data.round !== undefined) this.validateRound(data.round);
    return this.prisma.calibrationExample.update({ where: { id: existing.id }, data });
  }
  async delete(actor: AuthenticatedUser, id: string) {
    this.assertAdmin(actor); const existing = await this.get(id);
    await this.prisma.calibrationExample.delete({ where: { id: existing.id } });
    return { success: true };
  }
  private validatePair(leftItem: string, rightItem: string): void {
    if (!leftItem.trim() || !rightItem.trim()) throw new BadRequestException("leftItem and rightItem must be non-empty.");
  }
  private validateScore(score: number): void {
    if (!Number.isInteger(score) || score < 0 || score > 100) throw new BadRequestException("score must be an integer from 0 to 100.");
  }
  private validateRound(round: number | null | undefined): void {
    if (round !== undefined && round !== null && (!Number.isInteger(round) || round < 1)) throw new BadRequestException("round must be a positive integer or null.");
  }
}
