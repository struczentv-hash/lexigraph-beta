import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { StringDecoder } from "node:string_decoder";
import { AdminBootstrapService } from "../auth/admin-bootstrap.service.js";
import { PasswordHasher } from "../auth/password-hasher.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

type RawTerminalInput = NodeJS.ReadStream & {
  setRawMode?: (mode: boolean) => void;
};

const MAX_CONNECT_ATTEMPTS = 6;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 8_000];

async function ask(prompt: string): Promise<string> {
  const readline = createInterface({ input: stdin, output: stdout });
  try {
    return await readline.question(prompt);
  } finally {
    readline.close();
  }
}

async function askHidden(prompt: string): Promise<string> {
  const terminal = stdin as RawTerminalInput;
  if (!stdin.isTTY || typeof terminal.setRawMode !== "function") {
    throw new Error("Password entry requires an interactive terminal.");
  }

  stdout.write(prompt);
  terminal.setRawMode(true);
  stdin.resume();

  return new Promise<string>((resolve, reject) => {
    let value = "";
    let escapeState: "none" | "after-escape" | "control-sequence" = "none";
    const decoder = new StringDecoder("utf8");

    const cleanup = (): void => {
      stdin.off("data", onData);
      stdin.off("error", onError);
      terminal.setRawMode?.(false);
      stdin.pause();
      stdout.write("\n");
    };

    const onError = (error: Error): void => {
      cleanup();
      reject(error);
    };

    const onData = (chunk: Buffer): void => {
      for (const character of decoder.write(chunk)) {
        if (escapeState === "after-escape") {
          escapeState =
            character === "[" || character === "O"
              ? "control-sequence"
              : "none";
          continue;
        }

        if (escapeState === "control-sequence") {
          // Consume the entire ANSI/VT control sequence (arrows, function keys, etc.).
          if (character >= "@" && character <= "~") {
            escapeState = "none";
          }
          continue;
        }

        if (character === "\u001b") {
          escapeState = "after-escape";
          continue;
        }
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Bootstrap cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          continue;
        }
        // Ignore all remaining control characters; only printable input enters the password.
        if (character >= " " && character !== "\u007f") {
          value += character;
        }
      }
    };

    stdin.on("data", onData);
    stdin.on("error", onError);
  });
}

async function connectWithRetry(prisma: PrismaService): Promise<void> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await prisma.$connect();
      return;
    } catch (error) {
      lastError = error;
      if (attempt === MAX_CONNECT_ATTEMPTS) break;

      const delay = RETRY_DELAYS_MS[attempt - 1] ?? 8_000;
      stdout.write(
        `Database is not ready (attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}). Retrying in ${delay / 1_000}s...\n`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error(
    `Could not connect to PostgreSQL after ${MAX_CONNECT_ATTEMPTS} attempts. Check DATABASE_URL and database availability, then try again.`,
    { cause: lastError },
  );
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error(
      "DATABASE_URL is not set. Configure it in apps/api/.env or export it in your shell.",
    );
  }

  const username = (await ask("Initial ADMIN username: ")).trim();
  const password = await askHidden("Initial ADMIN password (input hidden): ");
  const confirmation = await askHidden("Confirm password (input hidden): ");

  if (password !== confirmation) {
    throw new Error("The passwords do not match.");
  }

  const prisma = new PrismaService();
  try {
    await connectWithRetry(prisma);
    const bootstrap = new AdminBootstrapService(prisma, new PasswordHasher());
    const admin = await bootstrap.createInitialAdmin(username, password);
    stdout.write(
      `Initial ADMIN created successfully. Username: ${admin.username}\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown bootstrap error.";
  stdout.write(`ADMIN bootstrap failed: ${message}\n`);
  process.exitCode = 1;
});
