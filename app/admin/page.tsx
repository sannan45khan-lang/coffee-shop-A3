import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import StatusBadge from "@/components/StatusBadge";

export const metadata: Metadata = { title: "Admin Dashboard" };

// ADMIN only. Reads summary numbers straight from the database.
export default async function AdminDashboardPage() {
  await requireRole(["ADMIN"], "/admin");

  const [userCount, drinkCount, orderCount, revenue, byStatus, recentOrders, topDrinks] = await Promise.all([
    prisma.user.count(),
    prisma.drink.count(),
    prisma.order.count(),
    prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true } }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, orderNumber: true, status: true, total: true, customerName: true, createdAt: true },
    }),
    prisma.orderItem.groupBy({ by: ["drinkName"], _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
  ]);

  const stats = [
    { label: "Revenue (Rs)", value: (revenue._sum.total ?? 0).toLocaleString() },
    { label: "Orders", value: orderCount },
    { label: "Drinks on menu", value: drinkCount },
    { label: "Users", value: userCount },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <h1 className="text-3xl font-bold text-amber-950">Admin Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100">
            <p className="text-3xl font-bold text-amber-900">{s.value}</p>
            <p className="text-sm text-stone-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100">
          <h2 className="mb-3 font-bold text-amber-950">Orders by status</h2>
          <ul className="flex flex-col gap-2">
            {byStatus.map((s) => (
              <li key={s.status} className="flex items-center justify-between">
                <StatusBadge status={s.status} />
                <span className="font-semibold">{s._count}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100">
          <h2 className="mb-3 font-bold text-amber-950">Best sellers</h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
            {topDrinks.map((d) => (
              <li key={d.drinkName}>
                {d.drinkName} <span className="text-stone-500">({d._sum.quantity} sold)</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-bold text-amber-950">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-amber-800 hover:underline">
              All →
            </Link>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {recentOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2">
                <Link href={`/dashboard/orders/${o.id}`} className="hover:underline">
                  #{o.orderNumber} · {o.customerName}
                </Link>
                <StatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
