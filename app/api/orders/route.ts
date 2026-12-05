import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { createOrder, OrderError, orderSelect } from "@/lib/orders";
import { isStaff } from "@/lib/session";
import { fieldErrors, orderQuerySchema, orderSchema } from "@/lib/validation";

// GET /api/orders?status=PENDING&page=1&limit=10  – logged in.
// Customers get only their own orders; baristas and admins get every order.
export async function GET(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const parsed = orderQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return jsonError("Invalid query parameters.", 400, fieldErrors(parsed.error));
    const { status, page, limit } = parsed.data;

    const where: Prisma.OrderWhereInput = {};
    if (!isStaff(user.role)) where.userId = user.id;
    if (status) where.status = status;

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: orderSelect,
      }),
    ]);
    return NextResponse.json({ orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    return serverError(error);
  }
}

// POST /api/orders  – logged in. Places an order for the current user.
export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const parsed = orderSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));

    const order = await createOrder(user.id, parsed.data);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) return jsonError(error.message, 400);
    return serverError(error);
  }
}
