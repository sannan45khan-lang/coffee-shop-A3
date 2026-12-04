import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import DrinkForm from "@/components/DrinkForm";

export const metadata: Metadata = { title: "Add Drink" };

export default async function NewDrinkPage() {
  await requireRole(["ADMIN"], "/admin/drinks/new");
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-amber-950">Add a drink</h1>
      <DrinkForm categories={categories} />
    </div>
  );
}
