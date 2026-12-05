import Link from "next/link";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/drinks", label: "Drinks" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/users", label: "Users" },
  { href: "/barista", label: "Order Queue" },
];

// Shared navigation for the admin area. The ADMIN check itself is done in
// proxy.ts and again inside every admin page and Server Action.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div>
      <div className="border-b border-amber-200 bg-amber-100">
        <nav className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 py-3 text-sm font-medium">
          <span className="mr-2 font-bold text-amber-950">Admin:</span>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="rounded-full bg-white px-3 py-1 text-amber-900 hover:bg-amber-200">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
