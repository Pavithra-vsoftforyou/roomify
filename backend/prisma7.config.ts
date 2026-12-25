// Prisma 7.10+ reads this file name. `prisma.config.ts` is reserved for Prisma 8.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // May be empty during `npm install`, before .env exists. Migrations need it.
    url: process.env.DATABASE_URL ?? "",
  },
});
