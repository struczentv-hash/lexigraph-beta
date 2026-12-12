import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";

export type AppearancePreferences = { mode: "dark" | "light"; accentColor: string };
export const DEFAULT_APPEARANCE: AppearancePreferences = { mode: "dark", accentColor: "#a5b4fc" };

@Injectable()
export class AppearanceService {
  constructor(private readonly prisma: PrismaService) {}
  async get(userId: string): Promise<AppearancePreferences> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { appearance: true } });
    if (!user) throw new NotFoundException("User not found.");
    return this.normalize(user.appearance);
  }
  async update(userId: string, value: AppearancePreferences): Promise<AppearancePreferences> {
    const updated = await this.prisma.user.update({
      where: { id: userId }, data: { appearance: value as Prisma.InputJsonValue }, select: { appearance: true },
    });
    return this.normalize(updated.appearance);
  }
  private normalize(value: Prisma.JsonValue | null): AppearancePreferences {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return DEFAULT_APPEARANCE;
    const candidate = value as Record<string, Prisma.JsonValue>;
    return {
      mode: candidate.mode === "light" ? "light" : "dark",
      accentColor: typeof candidate.accentColor === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate.accentColor)
        ? candidate.accentColor.toLowerCase() : DEFAULT_APPEARANCE.accentColor,
    };
  }
}
