import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need Neon's direct address. On the pooled one their lock outlives the run and blocks the next.
    url: process.env["DATABASE_URL"]?.replace("-pooler.", "."),
  },
});
