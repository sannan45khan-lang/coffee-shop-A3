import "server-only";
import type { OrderStatus, Prisma, Role } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "./prisma";
import type { orderSchema } from "./validation";

export const TAX_RATE = 0.05;

export class OrderError extends Error {}

type OrderInput = z.infer<typeof orderSchema>;

export const orderSelect = {
  id: true,
  orderNumber: true,
  status: true,
  customerName: true,
  phone: true,
  pickupTime: true,
  paymentMethod: true,
  subtotal: true,
  tax: true,
  total: true,
  createdAt: true,
  userId: true,
  user: { select: { name: true, email: true } },
  items: {
    select: { id: true, drinkId: true, drinkName: true, size: true, milk: true, extras: true, unitPrice: true, quantity: true },
  },
} satisfies Prisma.OrderSelect;

// Creates an order for a user. Prices are always recalculated here from the
// database: the browser only sends drink ids and chosen options, never prices.
export async function createOrder(userId: string, input: OrderInput) {
  const drinkIds = [...new Set(input.items.map((i) => i.drinkId))];
  const [drinks, options] = await Promise.all([
    prisma.drink.findMany({ where: { id: { in: drinkIds }, available: true } }),
    prisma.option.findMany(),
  ]);

  const findOption = (type: string, name: string) => options.find((o) => o.type === type && o.name === name);

  const items = input.items.map((item) => {
    const drink = drinks.find((d) => d.id === item.drinkId);
    if (!drink) throw new OrderError("One of the drinks in your order is no longer available.");

    const size = findOption("SIZE", item.size);
    const milk = findOption("MILK", item.milk);
    if (!size || !milk) throw new OrderError(`Invalid size or milk for ${drink.name}.`);

    const extras = [...new Set(item.extras)].map((name) => {
      const extra = findOption("EXTRA", name);
      if (!extra) throw new OrderError(`Invalid extra "${name}".`);
      return extra;
    });

    const unitPrice = drink.price + size.extraPrice + milk.extraPrice + extras.reduce((sum, e) => sum + e.extraPrice, 0);
    return {
      drinkId: drink.id,
      drinkName: drink.name,
      size: size.name,
      milk: milk.name,
      extras: extras.map((e) => e.name),
      unitPrice,
      quantity: item.quantity,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const tax = Math.round(subtotal * TAX_RATE);

  // Atomic +1 on the counter gives each order a unique, readable number.
  const counter = await prisma.counter.upsert({
    where: { name: "order" },
    update: { value: { increment: 1 } },
    create: { name: "order", value: 1001 },
  });

  return prisma.order.create({
    data: {
      orderNumber: counter.value,
      userId,
      customerName: input.customerName,
      phone: input.phone,
      pickupTime: input.pickupTime,
      paymentMethod: input.paymentMethod,
      subtotal,
      tax,
      total: subtotal + tax,
      items: { create: items },
    },
    select: orderSelect,
  });
}

// Who may move an order from one status to another.
// Staff (barista/admin): PENDING → PREPARING → READY → COMPLETED, or cancel any open order.
// Customer: may only cancel their own order while it is still PENDING.
const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canChangeStatus(role: Role, isOwner: boolean, from: OrderStatus, to: OrderStatus) {
  if (role === "ADMIN" || role === "BARISTA") return NEXT_STATUS[from].includes(to);
  return isOwner && from === "PENDING" && to === "CANCELLED";
}

export function nextStaffStatus(from: OrderStatus): OrderStatus | null {
  return NEXT_STATUS[from].find((s) => s !== "CANCELLED") ?? null;
}
