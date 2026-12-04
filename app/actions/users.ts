"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { isObjectId, roleSchema } from "@/lib/validation";

// Server Action (ADMIN): change another user's role.
export async function updateUserRoleAction(formData: FormData): Promise<void> {
  const admin = await requireRole(["ADMIN"]);

  const userId = formData.get("userId")?.toString() ?? "";
  const parsed = roleSchema.safeParse({ role: formData.get("role") });
  if (!isObjectId(userId) || !parsed.success) throw new Error("Invalid request.");
  if (userId === admin.id) throw new Error("You cannot change your own role.");

  await prisma.user.update({ where: { id: userId }, data: { role: parsed.data.role } });
  revalidatePath("/admin/users");
}
