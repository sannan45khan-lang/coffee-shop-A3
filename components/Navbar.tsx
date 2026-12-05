import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/app/actions/auth";
import CartBadge from "./CartBadge";

// Server Component: it reads the session on the server to decide which links
// to show. Hiding links is only for convenience; every protected page and
// action checks the role again on the server.

interface NavLink {
  href: string;
  label: string;
}

const publicLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About" },
];

interface NavbarProps {
  shopName: string;
}

export default async function Navbar({ shopName }: NavbarProps) {
  const user = await getCurrentUser();

  const links = [...publicLinks];
  if (user) links.push({ href: "/dashboard", label: "My Orders" });
  if (user?.role === "BARISTA" || user?.role === "ADMIN") links.push({ href: "/barista", label: "Order Queue" });
  if (user?.role === "ADMIN") links.push({ href: "/admin", label: "Admin" });

  return (
    <header className="sticky top-0 z-10 bg-amber-950 text-amber-50 shadow">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-xl font-bold">
          ☕ {shopName}
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-sm sm:gap-5 sm:text-base">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-amber-300">
              {link.label}
            </Link>
          ))}
          <CartBadge />
          {user ? (
            <form action={logoutAction} className="flex items-center gap-2">
              <span className="hidden text-xs text-amber-300 md:inline" title={user.email}>
                {user.name.split(" ")[0]} · {user.role.toLowerCase()}
              </span>
              <button type="submit" className="rounded-full border border-amber-300 px-3 py-1 text-sm hover:bg-amber-900">
                Log out
              </button>
            </form>
          ) : (
            <Link href="/login" className="rounded-full border border-amber-300 px-3 py-1 text-sm hover:bg-amber-900">
              Log in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
