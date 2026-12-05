import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Access denied" };

// Shown when a logged-in user opens a page their role is not allowed to see.
export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl">🚫</p>
      <h1 className="mt-4 text-4xl font-bold text-amber-950">403 – Access Denied</h1>
      <p className="mt-3 text-stone-600">Sorry, your account does not have permission to open this page.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="rounded-lg bg-amber-800 px-5 py-2.5 font-semibold text-white hover:bg-amber-900">
          Go Home
        </Link>
        <Link href="/dashboard" className="rounded-lg border border-amber-800 px-5 py-2.5 font-semibold text-amber-800 hover:bg-amber-100">
          My Dashboard
        </Link>
      </div>
    </div>
  );
}
