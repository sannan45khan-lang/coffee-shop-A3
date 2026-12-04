import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser, serverError } from "@/lib/api";
import { userSelect } from "@/lib/users";

// GET /api/users  – ADMIN only. Password hashes are never selected.
export async function GET() {
  const { error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { ...userSelect, _count: { select: { orders: true } } },
    });
    return NextResponse.json({ users });
  } catch (error) {
    return serverError(error);
  }
}
