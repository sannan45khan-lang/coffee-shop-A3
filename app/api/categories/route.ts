import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serverError } from "@/lib/api";

// GET /api/categories  – public. Every category with its number of drinks.
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, _count: { select: { drinks: true } } },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return serverError(error);
  }
}
