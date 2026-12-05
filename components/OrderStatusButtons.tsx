import type { OrderStatus } from "@prisma/client";
import { updateOrderStatusAction } from "@/app/actions/orders";
import SubmitButton from "./SubmitButton";

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  PENDING: { status: "PREPARING", label: "Start preparing" },
  PREPARING: { status: "READY", label: "Mark ready" },
  READY: { status: "COMPLETED", label: "Mark collected" },
};

// Staff buttons: move the order to the next step, or cancel it.
// Both post to the updateOrderStatusAction Server Action.
export default function OrderStatusButtons({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const next = NEXT[status];
  if (!next) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <form action={updateOrderStatusAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="status" value={next.status} />
        <SubmitButton small pendingText="Saving...">
          {next.label}
        </SubmitButton>
      </form>
      <form action={updateOrderStatusAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="status" value="CANCELLED" />
        <SubmitButton small variant="secondary" pendingText="Saving..." confirmMessage="Cancel this order?">
          Cancel
        </SubmitButton>
      </form>
    </div>
  );
}
