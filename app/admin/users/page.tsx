import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { userSelect } from "@/lib/users";
import { updateUserRoleAction } from "@/app/actions/users";
import SubmitButton from "@/components/SubmitButton";

export const metadata: Metadata = { title: "Manage Users" };

const ROLES = ["CUSTOMER", "BARISTA", "ADMIN"] as const;

// ADMIN only: see every user and change their role. Password hashes are never selected.
export default async function AdminUsersPage() {
  const admin = await requireRole(["ADMIN"], "/admin/users");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { ...userSelect, _count: { select: { orders: true } } },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-amber-950">Users ({users.length})</h1>
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-amber-100">
        <table className="w-full text-left text-sm">
          <thead className="bg-amber-50 text-stone-600">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-amber-50">
                <td className="p-3 font-semibold">{u.name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.createdAt.toLocaleDateString("en-GB")}</td>
                <td className="p-3">{u._count.orders}</td>
                <td className="p-3">
                  {u.id === admin.id ? (
                    <span className="text-stone-500">{u.role} (you)</span>
                  ) : (
                    <form action={updateUserRoleAction} className="flex items-center gap-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <select name="role" defaultValue={u.role} className="rounded-lg border border-amber-200 bg-white px-2 py-1">
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <SubmitButton small variant="secondary" pendingText="...">
                        Save
                      </SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
