import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { deleteDrinkAction } from "@/app/actions/drinks";
import SubmitButton from "@/components/SubmitButton";

export const metadata: Metadata = { title: "Manage Drinks" };

const NOTICES: Record<string, string> = {
  saved: "Drink saved.",
  deleted: "Drink deleted.",
  hidden: "This drink is in past orders, so it was hidden from the menu instead of deleted.",
};

// ADMIN only: list every drink (also unavailable ones) with edit and delete.
export default async function AdminDrinksPage({ searchParams }: PageProps<"/admin/drinks">) {
  await requireRole(["ADMIN"], "/admin/drinks");
  const params = await searchParams;
  const notice = Object.keys(NOTICES).find((key) => params[key]);

  const drinks = await prisma.drink.findMany({
    orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      image: true,
      price: true,
      rating: true,
      popular: true,
      available: true,
      category: { select: { name: true } },
      _count: { select: { orderItems: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-amber-950">Drinks ({drinks.length})</h1>
        <Link href="/admin/drinks/new" className="rounded-lg bg-amber-800 px-5 py-2.5 font-semibold text-white hover:bg-amber-900">
          + Add drink
        </Link>
      </div>
      {notice && <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-800">{NOTICES[notice]}</p>}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-amber-100">
        <table className="w-full text-left text-sm">
          <thead className="bg-amber-50 text-stone-600">
            <tr>
              <th className="p-3">Drink</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Rating</th>
              <th className="p-3">Ordered</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {drinks.map((drink) => (
              <tr key={drink.id} className="border-t border-amber-50">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <Image src={drink.image} alt="" width={48} height={36} className="rounded" />
                    <span className="font-semibold">{drink.name}</span>
                    {drink.popular && <span className="text-xs text-amber-700">★ popular</span>}
                  </div>
                </td>
                <td className="p-3">{drink.category.name}</td>
                <td className="p-3">Rs {drink.price}</td>
                <td className="p-3">⭐ {drink.rating}</td>
                <td className="p-3">{drink._count.orderItems}×</td>
                <td className="p-3">
                  {drink.available ? (
                    <span className="text-green-700">On menu</span>
                  ) : (
                    <span className="text-stone-400">Hidden</span>
                  )}
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/admin/drinks/${drink.id}/edit`}
                      className="rounded-lg border border-amber-800 px-3 py-1.5 text-sm font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      Edit
                    </Link>
                    <form action={deleteDrinkAction}>
                      <input type="hidden" name="drinkId" value={drink.id} />
                      <SubmitButton small variant="danger" pendingText="..." confirmMessage={`Delete ${drink.name}?`}>
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
