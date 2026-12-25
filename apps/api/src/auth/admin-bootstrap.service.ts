import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";

const ADMIN_BOOTSTRAP_LOCK_ID = 7312026121004n;

export interface BootstrappedAdmin {
  id: string;
  username: string;
  role: "ADMIN";
  createdAt: Date;
}

@Injectable()
export class AdminBootstrapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async getSetupStatus(): Promise<{ adminExists: boolean }> {
    const admin = await this.prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    return { adminExists: Boolean(admin) };
  }

  async createInitialAdmin(
    username: string,
    password: string,
  ): Promise<BootstrappedAdmin> {
    const normalizedUsername = username.trim();
    if (normalizedUsername.length === 0 || normalizedUsername.length > 128) {
      throw new BadRequestException("Username must contain 1–128 characters.");
    }
    if (password.length < 8 || password.length > 128) {
      throw new BadRequestException("Password must contain 8–128 characters.");
    }

    // Avoid expensive password hashing after setup has already been completed.
    // The transaction below repeats this check under the shared advisory lock.
    const existingAdmin = await this.prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    if (existingAdmin) {
      throw new ConflictException(
        "An ADMIN account already exists. Initial setup is closed.",
      );
    }

    const passwordHash = await this.passwordHasher.hash(password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Return a supported scalar instead of PostgreSQL's void return type.
        // The advisory lock is still acquired within this transaction.
        await tx.$queryRaw`SELECT 1::int AS lock_acquired FROM (SELECT pg_advisory_xact_lock(${ADMIN_BOOTSTRAP_LOCK_ID})) AS advisory_lock`;

        const existingAdmin = await tx.user.findFirst({
          where: { role: "ADMIN" },
          select: { id: true },
        });
        if (existingAdmin) {
          throw new ConflictException(
            "An ADMIN account already exists. A second ADMIN cannot be created.",
          );
        }

        const adminId = randomUUID();
        const workspaceId = randomUUID();
        const admin = await tx.user.create({
          data: {
            id: adminId,
            username: normalizedUsername,
            passwordHash,
            role: "ADMIN",
            defaultWorkspaceId: workspaceId,
          },
          select: {
            id: true,
            username: true,
            role: true,
            createdAt: true,
          },
        });

        await tx.workspace.create({
          data: { id: workspaceId, userId: adminId, name: "My Workspace" },
        });

        // Prisma exposes the enum union; this creation path explicitly sets ADMIN.
        return { ...admin, role: "ADMIN" as const };
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "An ADMIN already exists or the username is already in use.",
        );
      }
      throw error;
    }
  }
}
