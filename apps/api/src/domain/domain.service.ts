import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { writeChangeHistory } from "./change-history.writer.js";

type LexicalType = "WORD" | "PHRASE" | "IDIOM";
type CEFRBand = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
type PartOfSpeech = "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "PRONOUN" | "DETERMINER" | "PREPOSITION" | "CONJUNCTION" | "INTERJECTION";

function uniqueError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

@Injectable()
export class DomainService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwnerAccess(user: AuthenticatedUser, ownerId: string): Promise<void> {
    if (user.role === "ADMIN" || user.id === ownerId) return;
    throw new ForbiddenException("You do not have access to this user's data.");
  }

  private async getProfile(user: AuthenticatedUser, id: string) {
    const profile = await this.prisma.wordProfile.findUnique({ where: { id } });
    if (!profile) throw new NotFoundException("WordProfile not found.");
    await this.assertOwnerAccess(user, profile.userId);
    return profile;
  }

  private async getSense(user: AuthenticatedUser, id: string) {
    const sense = await this.prisma.senseNode.findUnique({
      where: { id },
      include: { wordProfile: { select: { userId: true } } },
    });
    if (!sense) throw new NotFoundException("SenseNode not found.");
    await this.assertOwnerAccess(user, sense.wordProfile.userId);
    return sense;
  }

  private async getExample(user: AuthenticatedUser, id: string) {
    const example = await this.prisma.senseExample.findUnique({
      where: { id },
      include: { senseNode: { include: { wordProfile: { select: { userId: true } } } } },
    });
    if (!example) throw new NotFoundException("SenseExample not found.");
    await this.assertOwnerAccess(user, example.senseNode.wordProfile.userId);
    return example;
  }

  async createWordProfile(input: { userId: string; headword: string; lexicalType: LexicalType; pronunciation?: string | null; cefrBand?: CEFRBand | null }) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.wordProfile.create({
          data: { ...input },
          include: { senses: true },
        });
        await writeChangeHistory(tx, { userId: input.userId, entityType: "WORD_PROFILE", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual vocabulary creation" });
        return created;
      });
    } catch (error) {
      if (uniqueError(error)) throw new ConflictException("This lexical item already exists in the selected user's profile.");
      throw error;
    }
  }

  async listWordProfiles(user: AuthenticatedUser, requestedOwnerId?: string) {
    const ownerId = user.role === "ADMIN" ? requestedOwnerId : user.id;
    if (requestedOwnerId && user.role !== "ADMIN" && requestedOwnerId !== user.id) {
      throw new ForbiddenException("You cannot list another user's WordProfiles.");
    }
    return this.prisma.wordProfile.findMany({
      where: ownerId ? { userId: ownerId } : {},
      orderBy: [{ headword: "asc" }, { lexicalType: "asc" }, { id: "asc" }],
      include: { senses: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
    });
  }

  async getWordProfile(user: AuthenticatedUser, id: string) {
    const profile = await this.getProfile(user, id);
    return this.prisma.wordProfile.findUnique({
      where: { id: profile.id },
      include: { senses: { include: { examples: true } } },
    });
  }

  async updateWordProfile(user: AuthenticatedUser, id: string, data: { headword?: string; lexicalType?: LexicalType; pronunciation?: string | null; cefrBand?: CEFRBand | null }) {
    const profile = await this.getProfile(user, id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.wordProfile.findUnique({ where: { id: profile.id } });
        if (!before) throw new NotFoundException("WordProfile not found.");
        const after = await tx.wordProfile.update({ where: { id: profile.id }, data });
        await writeChangeHistory(tx, { userId: profile.userId, entityType: "WORD_PROFILE", entityId: profile.id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual vocabulary edit" });
        return after;
      });
    } catch (error) {
      if (uniqueError(error)) throw new ConflictException("This lexical item already exists in the selected user's profile.");
      throw error;
    }
  }

  async deleteWordProfile(user: AuthenticatedUser, id: string) {
    const profile = await this.getProfile(user, id);
    await this.prisma.$transaction(async (tx) => {
      const before = await tx.wordProfile.findUnique({
        where: { id: profile.id },
        include: { senses: { include: { examples: true } } },
      });
      if (!before) throw new NotFoundException("WordProfile not found.");
      await tx.wordProfile.delete({ where: { id: profile.id } });
      await writeChangeHistory(tx, { userId: profile.userId, entityType: "WORD_PROFILE", entityId: profile.id, action: "DELETED", beforeData: before, reason: "Manual vocabulary deletion; child records were cascade-deleted" });
    });
    return { success: true };
  }

  async createSenseNode(user: AuthenticatedUser, input: {
    wordProfileId: string; partOfSpeech: PartOfSpeech; vietnameseMeaning: string;
    definition?: string | null; context?: string | null; register?: string | null;
    connotation?: string | null; intensity?: string | null;
  }) {
    await this.getProfile(user, input.wordProfileId);
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.senseNode.create({ data: input, include: { examples: true } });
      await writeChangeHistory(tx, { userId: user.id, entityType: "SENSE_NODE", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual meaning creation" });
      return created;
    });
  }

  async listSenseNodes(user: AuthenticatedUser, wordProfileId: string) {
    await this.getProfile(user, wordProfileId);
    return this.prisma.senseNode.findMany({
      where: { wordProfileId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { examples: true },
    });
  }

  async getSenseNode(user: AuthenticatedUser, id: string) {
    const sense = await this.getSense(user, id);
    return this.prisma.senseNode.findUnique({
      where: { id: sense.id },
      include: { examples: true },
    });
  }

  async updateSenseNode(user: AuthenticatedUser, id: string, data: Record<string, string | null>) {
    const sense = await this.getSense(user, id);
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.senseNode.findUnique({ where: { id: sense.id } });
      if (!before) throw new NotFoundException("SenseNode not found.");
      const after = await tx.senseNode.update({ where: { id: sense.id }, data });
      await writeChangeHistory(tx, { userId: sense.wordProfile.userId, entityType: "SENSE_NODE", entityId: sense.id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual meaning edit" });
      return after;
    });
  }

  async deleteSenseNode(user: AuthenticatedUser, id: string) {
    const sense = await this.getSense(user, id);
    await this.prisma.$transaction(async (tx) => {
      const before = await tx.senseNode.findUnique({ where: { id: sense.id }, include: { examples: true } });
      if (!before) throw new NotFoundException("SenseNode not found.");
      await tx.senseNode.delete({ where: { id: sense.id } });
      await writeChangeHistory(tx, { userId: sense.wordProfile.userId, entityType: "SENSE_NODE", entityId: sense.id, action: "DELETED", beforeData: before, reason: "Manual meaning deletion; dependent examples and relationships follow existing cascade rules" });
    });
    return { success: true };
  }

  async createSenseExample(user: AuthenticatedUser, senseNodeId: string, data: { sentence: string; translation?: string | null }) {
    await this.getSense(user, senseNodeId);
    const sense = await this.getSense(user, senseNodeId);
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.senseExample.create({ data: { senseNodeId, ...data } });
      await writeChangeHistory(tx, { userId: sense.wordProfile.userId, entityType: "SENSE_EXAMPLE", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual example creation" });
      return created;
    });
  }

  async listSenseExamples(user: AuthenticatedUser, senseNodeId: string) {
    await this.getSense(user, senseNodeId);
    return this.prisma.senseExample.findMany({
      where: { senseNodeId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  }

  async updateSenseExample(user: AuthenticatedUser, id: string, data: { sentence?: string; translation?: string | null }) {
    const example = await this.getExample(user, id);
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.senseExample.findUnique({ where: { id: example.id } });
      if (!before) throw new NotFoundException("SenseExample not found.");
      const after = await tx.senseExample.update({ where: { id: example.id }, data });
      await writeChangeHistory(tx, { userId: example.senseNode.wordProfile.userId, entityType: "SENSE_EXAMPLE", entityId: example.id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual example edit" });
      return after;
    });
  }

  async deleteSenseExample(user: AuthenticatedUser, id: string) {
    const example = await this.getExample(user, id);
    await this.prisma.$transaction(async (tx) => {
      const before = await tx.senseExample.findUnique({ where: { id: example.id } });
      if (!before) throw new NotFoundException("SenseExample not found.");
      await tx.senseExample.delete({ where: { id: example.id } });
      await writeChangeHistory(tx, { userId: example.senseNode.wordProfile.userId, entityType: "SENSE_EXAMPLE", entityId: example.id, action: "DELETED", beforeData: before, reason: "Manual example deletion" });
    });
    return { success: true };
  }
}
