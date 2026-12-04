import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { refreshDrinkRating } from "@/lib/drinks";
import { fieldErrors, isObjectId, reviewSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/drinks/[id]/reviews">;

// GET /api/drinks/:id/reviews  – public
export async function GET(_request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Drink not found.", 404);
    const reviews = await prisma.review.findMany({
      where: { drinkId: id },
      orderBy: { createdAt: "desc" },
      select: { id: true, rating: true, comment: true, createdAt: true, user: { select: { name: true } } },
    });
    return NextResponse.json({ reviews });
  } catch (error) {
    return serverError(error);
  }
}

// POST /api/drinks/:id/reviews  – logged in. Adds or updates the user's own review.
export async function POST(request: Request, ctx: Ctx) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Drink not found.", 404);
    const drink = await prisma.drink.findUnique({ where: { id }, select: { id: true } });
    if (!drink) return jsonError("Drink not found.", 404);

    const parsed = reviewSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));

    const review = await prisma.review.upsert({
      where: { userId_drinkId: { userId: user.id, drinkId: id } },
      update: parsed.data,
      create: { ...parsed.data, userId: user.id, drinkId: id },
      select: { id: true, rating: true, comment: true, createdAt: true },
    });
    await refreshDrinkRating(id);
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
