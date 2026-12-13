import { Prisma } from "../generated/prisma/client.js";

export type HistoryEntityType =
  | "WORD_PROFILE" | "SENSE_NODE" | "SENSE_EXAMPLE"
  | "MEANING_BOND" | "WORDFORM_BOND" | "CLUSTER" | "CLUSTER_MEMBERSHIP";
export type HistoryAction = "CREATED" | "UPDATED" | "DELETED" | "MERGED" | "SPLIT" | "MOVED" | "ACTIVATED";

export async function writeChangeHistory(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    entityType: HistoryEntityType;
    entityId: string;
    action: HistoryAction;
    beforeData?: unknown | null;
    afterData?: unknown | null;
    reason?: string | null;
    aiProposalId?: string | null;
  },
): Promise<void> {
  await tx.changeHistory.create({
    data: {
      userId: input.userId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      beforeData: input.beforeData == null ? Prisma.DbNull : input.beforeData as Prisma.InputJsonValue,
      afterData: input.afterData == null ? Prisma.DbNull : input.afterData as Prisma.InputJsonValue,
      reason: input.reason ?? null,
      aiProposalId: input.aiProposalId ?? null,
    },
  });
}
