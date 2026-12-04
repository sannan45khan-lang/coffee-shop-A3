import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { orderSelect } from "@/lib/orders";
import { orderQuerySchema, ORDER_STATUSES } from "@/lib/validation";
import StatusBadge from "@/components/StatusBadge";
import OrderItemsList from "@/components/OrderItemsList";
import OrderStatusButtons from "@/components/OrderStatusButtons";

export const metadata: Metadata = { title: "All Orders" };

// ADMIN only: every customer's orders, filter by status, 10 per page.
export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireRole(["ADMIN"], "/admin/orders");
  const parsed = orderQuerySchema.safeParse(await searchParams);
  const { status, page, limit } = parsed.success ? parsed.data : { status: undefined, page: 1, limit: 10 };

  const where: Prisma.OrderWhereInput = status ? { status } : {};
  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit, select: orderSelect }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const link = (p: number, s = status) => `/admin/orders?${new URLSearchParams({ ...(s ? { status: s } : {}), page: String(p) })}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-4 text-3xl font-bold text-amber-950">All Orders ({total})</h1>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/orders" className={`rounded-full px-4 py-1.5 text-sm font-medium ${!status ? "bg-amber-800 text-white" : "bg-amber-100 text-amber-900"}`}>
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={link(1, s)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === s ? "bg-amber-800 text-white" : "bg-amber-100 text-amber-900"}`}
          >
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {orders.length === 0 && <p className="rounded-xl bg-white p-8 text-center text-stone-500">No orders found.</p>}
        {orders.map((order) => (
          <article key={order.id} className="grid gap-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <Link href={`/dashboard/orders/${order.id}`} className="text-lg font-bold text-stone-800 hover:underline">
                  #{order.orderNumber}
                </Link>
                <StatusBadge status={order.status} />
              </div>
              <p className="mt-1 text-sm text-stone-600">
                {order.user.name} ({order.user.email})
              </p>
              <p className="text-sm text-stone-500">{order.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              <p className="mt-1 font-semibold text-amber-900">Rs {order.total}</p>
            </div>
            <div className="md:col-span-2 flex flex-col gap-3">
              <OrderItemsList items={order.items} />
              <OrderStatusButtons orderId={order.id} status={order.status} />
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4 text-sm">
        {page > 1 && <Link href={link(page - 1)} className="font-semibold text-amber-800 hover:underline">← Previous</Link>}
        <span className="text-stone-500">
          Page {page} of {totalPages}
        </span>
        {page < totalPages && <Link href={link(page + 1)} className="font-semibold text-amber-800 hover:underline">Next →</Link>}
      </div>
    </div>
  );
}
