import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { drinkSelect, listDrinks } from "@/lib/drinks";
import { drinkQuerySchema, drinkSchema, fieldErrors } from "@/lib/validation";

// GET /api/drinks?q=latte&category=hot-coffee&sort=price-low&page=1&limit=12  – public
export async function GET(request: Request) {
  try {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const parsed = drinkQuerySchema.safeParse(params);
    if (!parsed.success) return jsonError("Invalid query parameters.", 400, fieldErrors(parsed.error));

    return NextResponse.json(await listDrinks(parsed.data));
  } catch (error) {
    return serverError(error);
  }
}

// POST /api/drinks  – ADMIN only. Adds a drink to the menu.
export async function POST(request: Request) {
  const { error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const parsed = drinkSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));

    const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
    if (!category) return jsonError("Category not found.", 400, { categoryId: "Category not found." });

    const drink = await prisma.drink.create({ data: parsed.data, select: drinkSelect });
    return NextResponse.json({ drink }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("A drink with this slug already exists.", 409, { slug: "This slug is already used." });
    }
    return serverError(error);
  }
}
