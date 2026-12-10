import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Runtime API connections use DATABASE_URL (Neon pooled endpoint).
    // Prisma CLI operations such as migrations use the direct endpoint.
    url: env("DATABASE_URL_UNPOOLED"),
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
