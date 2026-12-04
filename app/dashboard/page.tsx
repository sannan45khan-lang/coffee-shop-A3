import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { drinkSelect } from "@/lib/drinks";
import { toDrink } from "@/lib/to-drink";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import DrinkCard from "@/components/DrinkCard";

export const metadata: Metadata = { title: "My Dashboard", description: "Your orders and favourite drinks." };

// Server Component. Only the logged-in user's own orders are queried (where: { userId }).
export default async function DashboardPage() {
  const user = await requireUser("/dashboard");

  const [orders, me] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, orderNumber: true, status: true, total: true, createdAt: true, _count: { select: { items: true } } },
    }),
    prisma.user.findUnique({ where: { id: user.id }, select: { favoriteDrinks: { select: drinkSelect } } }),
  ]);
  const favorites = (me?.favoriteDrinks ?? []).filter((d) => d.available).map(toDrink);
  const activeCount = orders.filter((o) => ["PENDING", "PREPARING", "READY"].includes(o.status)).length;

  return (
    <div>
      <PageHeader title={`Hi, ${user.name.split(" ")[0]}!`} subtitle="Track your orders and find your favourite drinks." />
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Orders placed" value={orders.length} />
          <Stat label="Active orders" value={activeCount} />
          <Stat label="Favourite drinks" value={favorites.length} />
        </div>

        <section>
          <h2 className="mb-4 text-2xl font-bold text-amber-950">My Orders</h2>
          {orders.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-stone-600 shadow-sm">
              You have not ordered yet.{" "}
              <Link href="/menu" className="font-semibold text-amber-800 hover:underline">
                Browse the menu
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-amber-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-amber-50 text-stone-600">
                  <tr>
                    <th className="p-3">Order</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Status</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-t border-amber-50">
                      <td className="p-3 font-semibold">#{order.orderNumber}</td>
                      <td className="p-3">{order.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                      <td className="p-3">{order._count.items}</td>
                      <td className="p-3">Rs {order.total}</td>
                      <td className="p-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="p-3 text-right">
                        <Link href={`/dashboard/orders/${order.id}`} className="font-semibold text-amber-800 hover:underline">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-bold text-amber-950">My Favourites</h2>
          {favorites.length === 0 ? (
            <p className="text-stone-600">Tap &quot;♡ Add to favourites&quot; on any drink page to save it here.</p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.map((drink) => (
                <DrinkCard key={drink.id} drink={drink} label="♥" />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white p-5 text-center shadow-sm ring-1 ring-amber-100">
      <p className="text-3xl font-bold text-amber-900">{value}</p>
      <p className="text-sm text-stone-500">{label}</p>
    </div>
  );
}
