import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { StringDecoder } from "node:string_decoder";
import { AdminBootstrapService } from "../auth/admin-bootstrap.service.js";
import { PasswordHasher } from "../auth/password-hasher.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

type RawTerminalInput = NodeJS.ReadStream & {
  setRawMode?: (mode: boolean) => void;
};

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
    const decoder = new StringDecoder("utf8");

    const cleanup = (): void => {
      stdin.off("data", onData);
      terminal.setRawMode?.(false);
      stdout.write("\n");
    };

    const onData = (chunk: Buffer): void => {
      for (const character of decoder.write(chunk)) {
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
        if (character >= " ") value += character;
      }
    };

    stdin.on("data", onData);
  });
}

async function main(): Promise<void> {
  const username = (await ask("Initial ADMIN username: ")).trim();
  const password = await askHidden("Initial ADMIN password (input hidden): ");
  const confirmation = await askHidden("Confirm password (input hidden): ");

  if (password !== confirmation) {
    throw new Error("The passwords do not match.");
  }

  const prisma = new PrismaService();
  try {
    await prisma.$connect();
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
