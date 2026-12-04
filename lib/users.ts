import "server-only";
import bcrypt from "bcryptjs";
import type { z } from "zod";
import { prisma } from "./prisma";
import type { registerSchema } from "./validation";

// Safe user fields: the password hash is never selected for responses.
export const userSelect = { id: true, name: true, email: true, role: true, image: true, createdAt: true } as const;

export class DuplicateEmailError extends Error {}

// Shared by the register Server Action and POST /api/register.
export async function registerUser(input: z.infer<typeof registerSchema>) {
  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) throw new DuplicateEmailError("An account with this email already exists.");

  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.user.create({
    data: { name: input.name, email: input.email, password: passwordHash, role: "CUSTOMER" },
    select: userSelect,
  });
}
