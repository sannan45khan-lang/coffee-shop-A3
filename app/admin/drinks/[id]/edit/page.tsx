import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { drinkSelect } from "@/lib/drinks";
import { toDrink } from "@/lib/to-drink";
import { isObjectId } from "@/lib/validation";
import DrinkForm from "@/components/DrinkForm";

export const metadata: Metadata = { title: "Edit Drink" };

export default async function EditDrinkPage({ params }: PageProps<"/admin/drinks/[id]/edit">) {
  const { id } = await params;
  await requireRole(["ADMIN"], `/admin/drinks/${id}/edit`);
  if (!isObjectId(id)) notFound();

  const [row, categories] = await Promise.all([
    prisma.drink.findUnique({ where: { id }, select: drinkSelect }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!row) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-amber-950">Edit {row.name}</h1>
      <DrinkForm categories={categories} drink={{ ...toDrink(row), categoryId: row.category.id }} />
    </div>
  );
}
