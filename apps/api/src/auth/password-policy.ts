import { BadRequestException } from "@nestjs/common";

export function assertValidPassword(password: string): void {
  if (password.length < 8 || password.length > 128) {
    throw new BadRequestException("Password must contain 8–128 characters.");
  }
}

export function normalizeUsername(username: string): string {
  const normalized = username.trim();
  if (normalized.length === 0 || normalized.length > 128) {
    throw new BadRequestException("Username must contain 1–128 characters.");
  }
  return normalized;
}
