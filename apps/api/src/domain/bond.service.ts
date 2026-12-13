import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { writeChangeHistory } from "./change-history.writer.js";

type DirectionDimension = "INTENSITY" | "FORMALITY" | "SPECIFICITY";
type DirectionRelation = "A_LESS_THAN_B" | "A_GREATER_THAN_B" | "A_EQUAL_TO_B";
type DirectionalAttribute = { dimension: DirectionDimension; relation: DirectionRelation };
type MeaningBondType = "SIMILARITY" | "ANTONYM";
type AntonymMode = "GRADABLE" | "COMPLEMENTARY" | "CONVERSE";

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function mapBondWriteError(error: unknown): never {
  if (isPrismaCode(error, "P2002")) throw new ConflictException("A Bond already exists for this pair of records.");
  if (isPrismaCode(error, "P2004")) throw new BadRequestException("The Bond violates a domain integrity rule.");
  if (isPrismaCode(error, "P2003") || isPrismaCode(error, "P2025")) {
    throw new NotFoundException("A Bond endpoint or record no longer exists.");
  }
  throw error;
}

@Injectable()
export class BondService {
  constructor(private readonly prisma: PrismaService) {}

  private assertOwnerAccess(actor: AuthenticatedUser, ownerId: string): void {
    if (actor.role !== "ADMIN" && actor.id !== ownerId) {
      throw new ForbiddenException("You do not have access to this user's data.");
    }
  }

  private assertSameOwner(ownerA: string, ownerB: string): void {
    if (ownerA !== ownerB) throw new BadRequestException("Both Bond endpoints must belong to the same User.");
  }

  private async getProfile(actor: AuthenticatedUser, id: string) {
    const profile = await this.prisma.wordProfile.findUnique({ where: { id } });
    if (!profile) throw new NotFoundException("WordProfile not found.");
    this.assertOwnerAccess(actor, profile.userId);
    return profile;
  }

  private async getSense(actor: AuthenticatedUser, id: string) {
    const sense = await this.prisma.senseNode.findUnique({
      where: { id },
      include: { wordProfile: { select: { userId: true } } },
    });
    if (!sense) throw new NotFoundException("SenseNode not found.");
    this.assertOwnerAccess(actor, sense.wordProfile.userId);
    return sense;
  }

  private async getWordformBond(actor: AuthenticatedUser, id: string) {
    const bond = await this.prisma.wordformBond.findUnique({
      where: { id },
      include: { wordProfileA: true, wordProfileB: true },
    });
    if (!bond) throw new NotFoundException("WordformBond not found.");
    this.assertOwnerAccess(actor, bond.wordProfileA.userId);
    this.assertOwnerAccess(actor, bond.wordProfileB.userId);
    this.assertSameOwner(bond.wordProfileA.userId, bond.wordProfileB.userId);
    return bond;
  }

  private async getMeaningBond(actor: AuthenticatedUser, id: string) {
    const bond = await this.prisma.meaningBond.findUnique({
      where: { id },
      include: {
        senseNodeA: { include: { wordProfile: { select: { userId: true } } } },
        senseNodeB: { include: { wordProfile: { select: { userId: true } } } },
      },
    });
    if (!bond) throw new NotFoundException("MeaningBond not found.");
    const ownerA = bond.senseNodeA.wordProfile.userId;
    const ownerB = bond.senseNodeB.wordProfile.userId;
    this.assertOwnerAccess(actor, ownerA);
    this.assertOwnerAccess(actor, ownerB);
    this.assertSameOwner(ownerA, ownerB);
    return bond;
  }

  async createWordformBond(actor: AuthenticatedUser, input: {
    wordProfileAId: string; wordProfileBId: string; level: number; evidence: string;
  }) {
    if (input.wordProfileAId === input.wordProfileBId) throw new BadRequestException("A WordformBond cannot link a WordProfile to itself.");
    const [a, b] = await Promise.all([this.getProfile(actor, input.wordProfileAId), this.getProfile(actor, input.wordProfileBId)]);
    this.assertSameOwner(a.userId, b.userId);
    if (a.lexicalType !== "WORD" || b.lexicalType !== "WORD") throw new BadRequestException("WordformBond endpoints must both be WORD profiles.");
    if (!Number.isInteger(input.level) || input.level < 1 || input.level > 4) throw new BadRequestException("WordformBond level must be an integer from 1 to 4.");
    if (!input.evidence.trim()) throw new BadRequestException("WordformBond evidence is required.");
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.wordformBond.create({
          data: { wordProfileAId: input.wordProfileAId, wordProfileBId: input.wordProfileBId, level: input.level, evidence: input.evidence.trim() },
          include: { wordProfileA: true, wordProfileB: true },
        });
        await writeChangeHistory(tx, { userId: a.userId, entityType: "WORDFORM_BOND", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual Wordform Bond creation" });
        return created;
      });
    } catch (error) { mapBondWriteError(error); }
  }

  async listWordformBonds(actor: AuthenticatedUser, requestedUserId?: string, wordProfileId?: string) {
    if (requestedUserId && actor.role !== "ADMIN" && requestedUserId !== actor.id) throw new ForbiddenException("You cannot list another user's WordformBonds.");
    if (wordProfileId) await this.getProfile(actor, wordProfileId);
    const ownerId = actor.role === "ADMIN" ? requestedUserId : actor.id;
    const clauses: Prisma.WordformBondWhereInput[] = [];
    if (ownerId) clauses.push({ OR: [
      { wordProfileA: { is: { userId: ownerId } } },
      { wordProfileB: { is: { userId: ownerId } } },
    ] });
    if (wordProfileId) clauses.push({ OR: [{ wordProfileAId: wordProfileId }, { wordProfileBId: wordProfileId }] });
    return this.prisma.wordformBond.findMany({
      ...(clauses.length ? { where: { AND: clauses } } : {}),
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { wordProfileA: true, wordProfileB: true },
    });
  }

  async getWordformBondById(actor: AuthenticatedUser, id: string) { return this.getWordformBond(actor, id); }

  async updateWordformBond(actor: AuthenticatedUser, id: string, data: { level?: number; evidence?: string }) {
    const current = await this.getWordformBond(actor, id);
    if (data.level !== undefined && (!Number.isInteger(data.level) || data.level < 1 || data.level > 4)) throw new BadRequestException("WordformBond level must be an integer from 1 to 4.");
    if (data.evidence !== undefined && !data.evidence.trim()) throw new BadRequestException("WordformBond evidence is required.");
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.wordformBond.findUnique({ where: { id }, include: { wordProfileA: true, wordProfileB: true } });
        if (!before) throw new NotFoundException("WordformBond not found.");
        const after = await tx.wordformBond.update({
          where: { id },
          data: { ...data, ...(data.evidence !== undefined ? { evidence: data.evidence.trim() } : {}) },
          include: { wordProfileA: true, wordProfileB: true },
        });
        await writeChangeHistory(tx, { userId: current.wordProfileA.userId, entityType: "WORDFORM_BOND", entityId: id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual Wordform Bond edit" });
        return after;
      });
    } catch (error) { mapBondWriteError(error); }
  }

  async deleteWordformBond(actor: AuthenticatedUser, id: string) {
    const current = await this.getWordformBond(actor, id);
    try {
      await this.prisma.$transaction(async (tx) => {
        const before = await tx.wordformBond.findUnique({ where: { id }, include: { wordProfileA: true, wordProfileB: true } });
        if (!before) throw new NotFoundException("WordformBond not found.");
        await tx.wordformBond.delete({ where: { id } });
        await writeChangeHistory(tx, { userId: current.wordProfileA.userId, entityType: "WORDFORM_BOND", entityId: id, action: "DELETED", beforeData: before, reason: "Manual Wordform Bond deletion" });
      });
      return { success: true };
    } catch (error) { mapBondWriteError(error); }
  }

  private validateMeaningState(input: { type: MeaningBondType; strength: number; antonymMode: AntonymMode | null }): void {
    if (input.type === "SIMILARITY") {
      if (!Number.isInteger(input.strength) || input.strength < 0 || input.strength > 100) throw new BadRequestException("Similarity Strength must be an integer from 0 to 100.");
      if (input.antonymMode !== null) throw new BadRequestException("antonymMode must be null for a SIMILARITY Bond.");
      return;
    }
    if (input.strength !== 0) throw new BadRequestException("Antonym Strength is fixed at 0.");
    if (!input.antonymMode || !["GRADABLE", "COMPLEMENTARY", "CONVERSE"].includes(input.antonymMode)) {
      throw new BadRequestException("antonymMode must be GRADABLE, COMPLEMENTARY, or CONVERSE for an ANTONYM Bond.");
    }
  }

  async createMeaningBond(actor: AuthenticatedUser, input: {
    senseNodeAId: string; senseNodeBId: string; type: MeaningBondType; strength: number;
    antonymMode: AntonymMode | null; directionalAttributes: DirectionalAttribute[] | null;
  }) {
    if (input.senseNodeAId === input.senseNodeBId) throw new BadRequestException("A MeaningBond cannot link a SenseNode to itself.");
    const [a, b] = await Promise.all([this.getSense(actor, input.senseNodeAId), this.getSense(actor, input.senseNodeBId)]);
    this.assertSameOwner(a.wordProfile.userId, b.wordProfile.userId);
    this.validateMeaningState(input);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.meaningBond.create({
          data: {
            senseNodeAId: input.senseNodeAId, senseNodeBId: input.senseNodeBId,
            type: input.type, strength: input.strength, antonymMode: input.antonymMode,
            ...(input.directionalAttributes === null ? {} : { directionalAttributes: input.directionalAttributes as Prisma.InputJsonValue }),
          },
          include: {
            senseNodeA: { include: { wordProfile: true } },
            senseNodeB: { include: { wordProfile: true } },
          },
        });
        await writeChangeHistory(tx, { userId: a.wordProfile.userId, entityType: "MEANING_BOND", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual Meaning Bond creation" });
        return created;
      });
    } catch (error) { mapBondWriteError(error); }
  }

  async listMeaningBonds(actor: AuthenticatedUser, requestedUserId?: string, senseNodeId?: string) {
    if (requestedUserId && actor.role !== "ADMIN" && requestedUserId !== actor.id) throw new ForbiddenException("You cannot list another user's MeaningBonds.");
    if (senseNodeId) await this.getSense(actor, senseNodeId);
    const ownerId = actor.role === "ADMIN" ? requestedUserId : actor.id;
    const clauses: Prisma.MeaningBondWhereInput[] = [];
    if (ownerId) clauses.push({ OR: [
      { senseNodeA: { is: { wordProfile: { is: { userId: ownerId } } } } },
      { senseNodeB: { is: { wordProfile: { is: { userId: ownerId } } } } },
    ] });
    if (senseNodeId) clauses.push({ OR: [{ senseNodeAId: senseNodeId }, { senseNodeBId: senseNodeId }] });
    return this.prisma.meaningBond.findMany({
      ...(clauses.length ? { where: { AND: clauses } } : {}),
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: {
        senseNodeA: { include: { wordProfile: true } },
        senseNodeB: { include: { wordProfile: true } },
      },
    });
  }

  async getMeaningBondById(actor: AuthenticatedUser, id: string) { return this.getMeaningBond(actor, id); }

  async updateMeaningBond(actor: AuthenticatedUser, id: string, data: {
    type?: MeaningBondType; strength?: number; antonymMode?: AntonymMode | null;
    directionalAttributes?: DirectionalAttribute[] | null;
    senseNodeAId?: string; senseNodeBId?: string;
  }) {
    const current = await this.getMeaningBond(actor, id);
    if ((data.senseNodeAId === undefined) !== (data.senseNodeBId === undefined)) {
      throw new BadRequestException("Both replacement SenseNode endpoints must be supplied together.");
    }
    if (data.senseNodeAId !== undefined && data.senseNodeBId !== undefined) {
      if (data.senseNodeAId === data.senseNodeBId) throw new BadRequestException("A MeaningBond cannot link a SenseNode to itself.");
      const [nextA, nextB] = await Promise.all([
        this.getSense(actor, data.senseNodeAId),
        this.getSense(actor, data.senseNodeBId),
      ]);
      this.assertSameOwner(nextA.wordProfile.userId, nextB.wordProfile.userId);
    }
    const next = {
      type: data.type ?? current.type,
      strength: data.strength ?? current.strength,
      antonymMode: data.antonymMode === undefined ? current.antonymMode : data.antonymMode,
    };
    this.validateMeaningState(next);
    const updateData: Prisma.MeaningBondUncheckedUpdateInput = {
      ...(data.senseNodeAId !== undefined ? { senseNodeAId: data.senseNodeAId } : {}),
      ...(data.senseNodeBId !== undefined ? { senseNodeBId: data.senseNodeBId } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.strength !== undefined ? { strength: data.strength } : {}),
      ...(data.antonymMode !== undefined ? { antonymMode: data.antonymMode } : {}),
    };
    if (data.directionalAttributes !== undefined) {
      updateData.directionalAttributes = data.directionalAttributes === null
        ? Prisma.DbNull
        : data.directionalAttributes as Prisma.InputJsonValue;
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.meaningBond.findUnique({
          where: { id },
          include: { senseNodeA: { include: { wordProfile: true } }, senseNodeB: { include: { wordProfile: true } } },
        });
        if (!before) throw new NotFoundException("MeaningBond not found.");
        const after = await tx.meaningBond.update({
          where: { id }, data: updateData,
          include: {
            senseNodeA: { include: { wordProfile: true } },
            senseNodeB: { include: { wordProfile: true } },
          },
        });
        await writeChangeHistory(tx, { userId: current.senseNodeA.wordProfile.userId, entityType: "MEANING_BOND", entityId: id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual Meaning Bond edit" });
        return after;
      });
    } catch (error) { mapBondWriteError(error); }
  }

  async deleteMeaningBond(actor: AuthenticatedUser, id: string) {
    const current = await this.getMeaningBond(actor, id);
    try {
      await this.prisma.$transaction(async (tx) => {
        const before = await tx.meaningBond.findUnique({
          where: { id },
          include: { senseNodeA: { include: { wordProfile: true } }, senseNodeB: { include: { wordProfile: true } } },
        });
        if (!before) throw new NotFoundException("MeaningBond not found.");
        await tx.meaningBond.delete({ where: { id } });
        await writeChangeHistory(tx, { userId: current.senseNodeA.wordProfile.userId, entityType: "MEANING_BOND", entityId: id, action: "DELETED", beforeData: before, reason: "Manual Meaning Bond deletion" });
      });
      return { success: true };
    } catch (error) { mapBondWriteError(error); }
  }
}
