"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { refreshDrinkRating } from "@/lib/drinks";
import { getCurrentUser, requireRole } from "@/lib/session";
import { drinkSchema, fieldErrors, formValues, isObjectId, reviewSchema } from "@/lib/validation";
import type { ActionState } from "@/data/types";

function readDrinkForm(formData: FormData) {
  return drinkSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    price: formData.get("price"),
    image: formData.get("image"),
    calories: formData.get("calories"),
    caffeineMg: formData.get("caffeineMg"),
    categoryId: formData.get("categoryId"),
    popular: formData.get("popular") === "on",
    available: formData.get("available") === "on",
  });
}

function refreshMenu() {
  revalidatePath("/");
  revalidatePath("/menu", "layout");
  revalidatePath("/admin/drinks");
}

// Server Action (ADMIN): create or update a drink from the admin form.
export async function saveDrinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole(["ADMIN"]);

  const drinkId = formData.get("drinkId")?.toString() || null;
  if (drinkId && !isObjectId(drinkId)) return { message: "Drink not found." };

  const values = formValues(formData, ["name", "slug", "description", "price", "image", "calories", "caffeineMg", "categoryId", "popular", "available"]);
  const parsed = readDrinkForm(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the errors below.", values };

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category) return { errors: { categoryId: "Choose a category." }, values };

  try {
    if (drinkId) {
      await prisma.drink.update({ where: { id: drinkId }, data: parsed.data });
    } else {
      await prisma.drink.create({ data: parsed.data });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { errors: { slug: "This slug is already used by another drink." }, values };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { message: "Drink not found." };
    }
    console.error("[saveDrink]", error);
    return { message: "Could not save the drink. Please try again.", values };
  }

  refreshMenu();
  redirect("/admin/drinks?saved=1");
}

// Server Action (ADMIN): delete a drink. Drinks that appear in old orders are
// hidden (available = false) instead, so order history stays correct.
export async function deleteDrinkAction(formData: FormData): Promise<void> {
  await requireRole(["ADMIN"]);
  const drinkId = formData.get("drinkId")?.toString() ?? "";
  if (!isObjectId(drinkId)) return;

  const drink = await prisma.drink.findUnique({
    where: { id: drinkId },
    select: { _count: { select: { orderItems: true } } },
  });
  if (!drink) return;

  if (drink._count.orderItems > 0) {
    await prisma.drink.update({ where: { id: drinkId }, data: { available: false } });
    refreshMenu();
    redirect("/admin/drinks?hidden=1");
  }

  await prisma.review.deleteMany({ where: { drinkId } });
  await prisma.drink.delete({ where: { id: drinkId } });
  refreshMenu();
  redirect("/admin/drinks?deleted=1");
}

// Server Action (logged in): add or update your own review of a drink.
export async function reviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please log in to write a review." };

  const drinkId = formData.get("drinkId")?.toString() ?? "";
  if (!isObjectId(drinkId)) return { message: "Drink not found." };
  const drink = await prisma.drink.findUnique({ where: { id: drinkId }, select: { slug: true } });
  if (!drink) return { message: "Drink not found." };

  const parsed = reviewSchema.safeParse({ rating: formData.get("rating"), comment: formData.get("comment") });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), message: "Please fix the errors below.", values: formValues(formData, ["rating", "comment"]) };
  }

  await prisma.review.upsert({
    where: { userId_drinkId: { userId: user.id, drinkId } },
    update: parsed.data,
    create: { ...parsed.data, userId: user.id, drinkId },
  });
  await refreshDrinkRating(drinkId);
  revalidatePath(`/menu/${drink.slug}`);
  return { ok: true, message: "Thanks! Your review was saved." };
}

// Server Action (logged in): add a drink to / remove it from your favourites.
export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(formData.get("path")?.toString() ?? "/menu")}`);

  const drinkId = formData.get("drinkId")?.toString() ?? "";
  if (!isObjectId(drinkId)) return;
  const drink = await prisma.drink.findUnique({ where: { id: drinkId }, select: { slug: true } });
  if (!drink) return;

  const me = await prisma.user.findUnique({ where: { id: user.id }, select: { favoriteDrinkIds: true } });
  const isFavorite = me?.favoriteDrinkIds.includes(drinkId);

  await prisma.user.update({
    where: { id: user.id },
    data: { favoriteDrinks: isFavorite ? { disconnect: { id: drinkId } } : { connect: { id: drinkId } } },
  });
  revalidatePath(`/menu/${drink.slug}`);
  revalidatePath("/dashboard");
}
