import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api";

// GET /api/me  – logged in. Returns the current user (no password hash).
export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;
  return NextResponse.json({ user });
}
