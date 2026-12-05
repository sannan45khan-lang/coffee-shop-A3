"use server";

import { revalidatePath } from "next/cache";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canChangeStatus, createOrder, OrderError } from "@/lib/orders";
import { getCurrentUser, isStaff } from "@/lib/session";
import { fieldErrors, formValues, isObjectId, orderSchema, orderStatusSchema } from "@/lib/validation";
import type { ActionState } from "@/data/types";

// Server Action: place an order from the checkout form.
// The cart items arrive as JSON in a hidden input; prices are recalculated on the server.
export async function placeOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please log in to place an order." };

  let items: unknown = [];
  try {
    items = JSON.parse(formData.get("items")?.toString() ?? "[]");
  } catch {
    return { message: "Your cart could not be read. Please refresh the page." };
  }

  const parsed = orderSchema.safeParse({
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    pickupTime: formData.get("pickupTime"),
    paymentMethod: formData.get("paymentMethod"),
    items,
  });
  const values = formValues(formData, ["customerName", "phone", "pickupTime", "paymentMethod"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the errors below.", values };

  try {
    const order = await createOrder(user.id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/barista");
    return { ok: true, orderId: order.id, orderNumber: order.orderNumber };
  } catch (error) {
    if (error instanceof OrderError) return { message: error.message, values };
    console.error("[placeOrder]", error);
    return { message: "Could not place your order. Please try again." };
  }
}

// Server Action: change an order's status.
// Used by the barista queue, the admin orders page and the customer's "Cancel" button.
// The permission rules are in lib/orders.ts (canChangeStatus).
export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) throw new Error("You must be logged in.");

  const orderId = formData.get("orderId")?.toString() ?? "";
  const parsed = orderStatusSchema.safeParse({ status: formData.get("status") });
  if (!isObjectId(orderId) || !parsed.success) throw new Error("Invalid request.");

  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { userId: true, status: true } });
  if (!order) throw new Error("Order not found.");

  const isOwner = order.userId === user.id;
  if (!isOwner && !isStaff(user.role)) throw new Error("You do not have permission to change this order.");
  if (!canChangeStatus(user.role, isOwner, order.status, parsed.data.status as OrderStatus)) {
    throw new Error(`Cannot change this order from ${order.status} to ${parsed.data.status}.`);
  }

  await prisma.order.update({ where: { id: orderId }, data: { status: parsed.data.status } });
  revalidatePath("/barista");
  revalidatePath("/admin/orders");
  revalidatePath("/dashboard", "layout");
}
