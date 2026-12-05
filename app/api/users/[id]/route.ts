import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";
import { userSelect } from "@/lib/users";
import { fieldErrors, isObjectId, roleSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/users/[id]">;

// PATCH /api/users/:id  { "role": "BARISTA" }  – ADMIN only.
export async function PATCH(request: Request, ctx: Ctx) {
  const { user, error } = await requireApiUser(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await ctx.params;
    if (!isObjectId(id)) return jsonError("User not found.", 404);

    const parsed = roleSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));
    if (id === user.id) return jsonError("You cannot change your own role.", 403);

    const target = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!target) return jsonError("User not found.", 404);

    const updated = await prisma.user.update({ where: { id }, data: { role: parsed.data.role }, select: userSelect });
    return NextResponse.json({ user: updated });
  } catch (error) {
    return serverError(error);
  }
}
