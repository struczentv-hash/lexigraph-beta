import { ForbiddenException, Injectable } from "@nestjs/common";
import { AuthenticatedUser } from "./auth.guard.js";

export interface OwnerScope {
  userId?: string;
}

/**
 * Shared policy for root records that carry userId directly.
 * For dependent records without userId, resolve the owner through the parent
 * relation and call assertCanAccessOwner before reading or mutating the record.
 */
@Injectable()
export class AuthorizationService {
  getOwnerScope(actor: AuthenticatedUser, requestedUserId?: string): OwnerScope {
    if (actor.role === "ADMIN") {
      return requestedUserId ? { userId: requestedUserId } : {};
    }

    if (requestedUserId && requestedUserId !== actor.id) {
      throw new ForbiddenException("You cannot access another user's data.");
    }
    return { userId: actor.id };
  }

  assertCanAccessOwner(actor: AuthenticatedUser, ownerUserId: string): void {
    if (actor.role !== "ADMIN" && actor.id !== ownerUserId) {
      throw new ForbiddenException("You cannot access another user's data.");
    }
  }
}
