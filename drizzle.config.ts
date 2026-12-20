import { defineConfig } from "drizzle-kit";

// Migrations use the direct, unpooled Neon connection. `drizzle-kit generate` never
// connects, so the URL is only read when a command actually talks to the database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
  strict: true,
});
