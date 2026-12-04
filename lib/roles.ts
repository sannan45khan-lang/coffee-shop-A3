import type { Role } from "@prisma/client";

// Small helpers with no server imports, so proxy.ts and client code can use them too.

export const isStaff = (role: Role | undefined) => role === "ADMIN" || role === "BARISTA";

// Where each role lands after logging in.
export function homeForRole(role: Role | undefined) {
  if (role === "ADMIN") return "/admin";
  if (role === "BARISTA") return "/barista";
  return "/dashboard";
}

// Only allow redirects to a path on our own site (stops open-redirect attacks
// like ?callbackUrl=https://evil.com).
export function safeCallbackUrl(url: string | null | undefined, fallback: string) {
  if (!url || !url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) return fallback;
  return url;
}
