import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import type { z } from "zod";
import type { drinkQuerySchema } from "./validation";

// Fields returned for a drink everywhere (API and pages).
export const drinkSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  price: true,
  image: true,
  calories: true,
  caffeineMg: true,
  rating: true,
  ratingCount: true,
  popular: true,
  available: true,
  category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.DrinkSelect;

export type DrinkWithCategory = Prisma.DrinkGetPayload<{ select: typeof drinkSelect }>;

type DrinkQuery = z.infer<typeof drinkQuerySchema>;

// Search (q), filter (category slug), sort and paginate. Used by GET /api/drinks.
export async function listDrinks(query: DrinkQuery, includeUnavailable = false) {
  const where: Prisma.DrinkWhereInput = {};
  if (!includeUnavailable) where.available = true;
  if (query.q) where.name = { contains: query.q, mode: "insensitive" };
  if (query.category) where.category = { slug: query.category };

  const orderBy: Prisma.DrinkOrderByWithRelationInput =
    query.sort === "price-low"
      ? { price: "asc" }
      : query.sort === "price-high"
        ? { price: "desc" }
        : query.sort === "rating"
          ? { rating: "desc" }
          : query.sort === "name"
            ? { name: "asc" }
            : { createdAt: "asc" };

  const [total, drinks] = await Promise.all([
    prisma.drink.count({ where }),
    prisma.drink.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: drinkSelect,
    }),
  ]);

  return {
    drinks,
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

// Recalculate a drink's average rating after a review is added or removed.
export async function refreshDrinkRating(drinkId: string) {
  const stats = await prisma.review.aggregate({
    where: { drinkId },
    _avg: { rating: true },
    _count: true,
  });
  await prisma.drink.update({
    where: { id: drinkId },
    data: {
      rating: Math.round((stats._avg.rating ?? 0) * 10) / 10,
      ratingCount: stats._count,
    },
  });
}

export async function getOptions() {
  const options = await prisma.option.findMany({ orderBy: { sortOrder: "asc" } });
  const pick = (type: string) =>
    options.filter((o) => o.type === type).map((o) => ({ name: o.name, extraPrice: o.extraPrice }));
  return { sizes: pick("SIZE"), milks: pick("MILK"), extras: pick("EXTRA") };
}
