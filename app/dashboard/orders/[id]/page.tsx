import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser, isStaff } from "@/lib/session";
import { orderSelect } from "@/lib/orders";
import { isObjectId } from "@/lib/validation";
import { updateOrderStatusAction } from "@/app/actions/orders";
import StatusBadge from "@/components/StatusBadge";
import OrderItemsList from "@/components/OrderItemsList";
import SubmitButton from "@/components/SubmitButton";

export const metadata: Metadata = { title: "Order details" };

const STEPS = ["PENDING", "PREPARING", "READY", "COMPLETED"] as const;

// Ownership check: a customer can only open their OWN order. Changing the id in
// the URL to someone else's order shows "not found" instead of their data.
export default async function OrderDetailPage({ params }: PageProps<"/dashboard/orders/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/orders/${id}`);
  if (!isObjectId(id)) notFound();

  const order = await prisma.order.findUnique({ where: { id }, select: orderSelect });
  if (!order || (order.userId !== user.id && !isStaff(user.role))) notFound();

  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/dashboard" className="text-sm font-medium text-amber-800 hover:underline">
        ← Back to my orders
      </Link>

      <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-amber-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-amber-950">Order #{order.orderNumber}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-sm text-stone-500">
          Placed {order.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · Pickup: {order.pickupTime} ·{" "}
          {order.paymentMethod}
        </p>

        {order.status !== "CANCELLED" && (
          <ol className="mt-6 grid grid-cols-4 gap-2 text-center text-xs font-medium">
            {STEPS.map((step, i) => (
              <li key={step} className={`rounded-lg p-2 ${i <= stepIndex ? "bg-amber-800 text-white" : "bg-amber-50 text-stone-500"}`}>
                {step.charAt(0) + step.slice(1).toLowerCase()}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 border-t border-amber-100 pt-4">
          <OrderItemsList items={order.items} />
        </div>
        <div className="mt-4 flex flex-col gap-1 border-t border-amber-100 pt-4 text-sm text-stone-700">
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>Rs {order.subtotal}</span>
          </p>
          <p className="flex justify-between">
            <span>Tax (5%)</span>
            <span>Rs {order.tax}</span>
          </p>
          <p className="flex justify-between text-lg font-bold text-amber-900">
            <span>Total</span>
            <span>Rs {order.total}</span>
          </p>
        </div>

        {/* Customers can cancel only while the order is still pending (checked again in the action). */}
        {order.status === "PENDING" && order.userId === user.id && (
          <form action={updateOrderStatusAction} className="mt-6">
            <input type="hidden" name="orderId" value={order.id} />
            <input type="hidden" name="status" value="CANCELLED" />
            <SubmitButton variant="danger" pendingText="Cancelling..." confirmMessage="Cancel this order?">
              Cancel order
            </SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
