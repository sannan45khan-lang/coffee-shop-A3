import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { canChangeStatus, orderSelect } from "@/lib/orders";
import { isStaff } from "@/lib/session";
import { fieldErrors, isObjectId, orderStatusSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/orders/[id]">;

// GET /api/orders/:id  – the owner, a barista or an admin.
export async function GET(_request: Request, ctx: Ctx) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Order not found.", 404);

    const order = await prisma.order.findUnique({ where: { id }, select: orderSelect });
    if (!order) return jsonError("Order not found.", 404);
    // Ownership check: another customer's order is "forbidden".
    if (order.userId !== user.id && !isStaff(user.role)) {
      return jsonError("You do not have permission to view this order.", 403);
    }
    return NextResponse.json({ order });
  } catch (error) {
    return serverError(error);
  }
}

// PATCH /api/orders/:id  { "status": "PREPARING" }
// Staff move orders through the steps; a customer may only cancel their own PENDING order.
export async function PATCH(request: Request, ctx: Ctx) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Order not found.", 404);

    const parsed = orderStatusSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));

    const order = await prisma.order.findUnique({ where: { id }, select: { userId: true, status: true } });
    if (!order) return jsonError("Order not found.", 404);

    const isOwner = order.userId === user.id;
    if (!isOwner && !isStaff(user.role)) return jsonError("You do not have permission to change this order.", 403);
    if (!canChangeStatus(user.role, isOwner, order.status, parsed.data.status)) {
      return jsonError(`Cannot change an order from ${order.status} to ${parsed.data.status}.`, 403);
    }

    const updated = await prisma.order.update({ where: { id }, data: { status: parsed.data.status }, select: orderSelect });
    return NextResponse.json({ order: updated });
  } catch (error) {
    return serverError(error);
  }
}

// DELETE /api/orders/:id  – ADMIN only (removes an order and its items).
export async function DELETE(_request: Request, ctx: Ctx) {
  const { error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("Order not found.", 404);
    const order = await prisma.order.findUnique({ where: { id }, select: { id: true } });
    if (!order) return jsonError("Order not found.", 404);

    await prisma.orderItem.deleteMany({ where: { orderId: id } });
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ message: "Order deleted." });
  } catch (error) {
    return serverError(error);
  }
}
