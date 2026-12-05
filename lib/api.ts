import "server-only";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { getCurrentUser, type SessionUser } from "./session";

// Every API error uses the same JSON shape: { "error": "message" }
// (plus "fields" with one message per invalid field for 400 errors).
export function jsonError(message: string, status: number, fields?: Record<string, string>) {
  return NextResponse.json(fields ? { error: message, fields } : { error: message }, { status });
}

// Logs the real error on the server, but the client only sees a generic message
// (no stack traces).
export function serverError(error: unknown) {
  console.error("[api]", error);
  return jsonError("Something went wrong on the server.", 500);
}

type ApiAuthResult = { user: SessionUser; error?: never } | { user?: never; error: NextResponse };

// For Route Handlers: 401 when logged out, 403 when the role is not allowed.
export async function requireApiUser(roles?: Role[]): Promise<ApiAuthResult> {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("You must be logged in.", 401) };
  if (roles && !roles.includes(user.role)) {
    return { error: jsonError("You do not have permission to do this.", 403) };
  }
  return { user };
}

// Reads a JSON body; returns null if the body is not valid JSON.
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
