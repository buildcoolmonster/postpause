import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis;

function connectionString(value) {
  if (!value) return value;
  const url = new URL(value);
  if (!url?.hostname.endsWith(".neon.tech")) return value;
  url.searchParams.set("sslmode", "verify-full");
  return url.href;
}

const pool = new Pool({
  connectionString: connectionString(process.env.DATABASE_URL),
  enableChannelBinding: true,
});
const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter,
    log: ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
