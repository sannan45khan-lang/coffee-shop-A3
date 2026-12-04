import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "./prisma";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
};

// Reads the session cookie, then loads the user from the database.
// We trust the database (not the cookie) for the role, so a role change by the
// admin takes effect immediately. cache() runs it once per request.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;

  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, image: true },
  });
});

// For pages and Server Actions: send logged-out users to /login.
export async function requireUser(callbackUrl = "/dashboard"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

// For pages and Server Actions: the user must have one of these roles, else 403 page.
export async function requireRole(roles: Role[], callbackUrl = "/dashboard"): Promise<SessionUser> {
  const user = await requireUser(callbackUrl);
  if (!roles.includes(user.role)) redirect("/403");
  return user;
}

export { isStaff, homeForRole } from "./roles";
