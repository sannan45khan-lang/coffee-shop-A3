import type { Metadata } from "next";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { orderSelect } from "@/lib/orders";
import PageHeader from "@/components/PageHeader";
import OrderItemsList from "@/components/OrderItemsList";
import OrderStatusButtons from "@/components/OrderStatusButtons";

export const metadata: Metadata = { title: "Order Queue", description: "Live queue of drinks to prepare." };

const COLUMNS: { status: OrderStatus; title: string }[] = [
  { status: "PENDING", title: "New" },
  { status: "PREPARING", title: "Preparing" },
  { status: "READY", title: "Ready for pickup" },
];

// BARISTA role (admins may open it too). Baristas can move orders along, but
// cannot edit the menu or users – those Server Actions require ADMIN.
export default async function BaristaPage() {
  const user = await requireRole(["BARISTA", "ADMIN"], "/barista");

  const orders = await prisma.order.findMany({
    where: { status: { in: ["PENDING", "PREPARING", "READY"] } },
    orderBy: { createdAt: "asc" }, // oldest first
    select: orderSelect,
  });

  return (
    <div>
      <PageHeader title="Order Queue" subtitle={`Signed in as ${user.name} (${user.role.toLowerCase()}). Oldest orders first.`} />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-3">
        {COLUMNS.map((column) => {
          const list = orders.filter((o) => o.status === column.status);
          return (
            <section key={column.status}>
              <h2 className="mb-3 text-lg font-bold text-amber-950">
                {column.title} <span className="text-stone-400">({list.length})</span>
              </h2>
              <div className="flex flex-col gap-3">
                {list.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-stone-400 shadow-sm">Nothing here.</p>}
                {list.map((order) => (
                  <article key={order.id} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-amber-100">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-bold text-stone-800">#{order.orderNumber}</h3>
                      <span className="text-xs text-stone-500">
                        {order.createdAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600">
                      {order.customerName} · {order.pickupTime}
                    </p>
                    <OrderItemsList items={order.items} />
                    <OrderStatusButtons orderId={order.id} status={order.status} />
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
