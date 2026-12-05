import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { drinkSelect } from "@/lib/drinks";
import { drinkUpdateSchema, fieldErrors, isObjectId } from "@/lib/validation";

type Ctx = RouteContext<"/api/drinks/[id]">;

// GET /api/drinks/:id  – public. :id may be the database id or the slug (e.g. "cappuccino").
export async function GET(_request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const drink = await prisma.drink.findFirst({
      where: isObjectId(id) ? { id } : { slug: id },
      select: drinkSelect,
    });
    if (!drink) return jsonError("Drink not found.", 404);
    return NextResponse.json({ drink });
  } catch (error) {
    return serverError(error);
  }
}

// PATCH /api/drinks/:id  – ADMIN only. Updates only the fields that are sent.
export async function PATCH(request: Request, ctx: Ctx) {
  const { error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Drink not found.", 404);

    const body = await readJson(request);
    if (!body || typeof body !== "object") return jsonError("Request body must be a JSON object.", 400);

    const parsed = drinkUpdateSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));
    // Keep only the keys the client actually sent (ignore schema defaults).
    const data = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => key in body));
    if (Object.keys(data).length === 0) return jsonError("Nothing to update.", 400);

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId as string } });
      if (!category) return jsonError("Category not found.", 400, { categoryId: "Category not found." });
    }

    const drink = await prisma.drink.update({ where: { id }, data, select: drinkSelect });
    return NextResponse.json({ drink });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") return jsonError("Drink not found.", 404);
      if (error.code === "P2002") return jsonError("A drink with this slug already exists.", 409);
    }
    return serverError(error);
  }
}

// PUT behaves like PATCH here (the admin form always sends every field).
export const PUT = PATCH;

// DELETE /api/drinks/:id  – ADMIN only.
export async function DELETE(_request: Request, ctx: Ctx) {
  const { error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Drink not found.", 404);

    const drink = await prisma.drink.findUnique({ where: { id }, select: { id: true, _count: { select: { orderItems: true } } } });
    if (!drink) return jsonError("Drink not found.", 404);
    // Old orders point at this drink, so it cannot be removed; hide it instead.
    if (drink._count.orderItems > 0) {
      return jsonError("This drink appears in past orders. Mark it as unavailable instead of deleting it.", 409);
    }

    await prisma.drink.delete({ where: { id } });
    return NextResponse.json({ message: "Drink deleted." });
  } catch (error) {
    return serverError(error);
  }
}
