import { PrismaClient } from "@prisma/client";

// One shared Prisma Client for the whole app.
// In development Next.js reloads modules on every change, which would create a
// new client (and a new connection pool) each time, so we keep it on globalThis.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
