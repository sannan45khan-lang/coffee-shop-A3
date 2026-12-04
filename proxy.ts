import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { homeForRole } from "./lib/roles";

// The proxy (called "middleware" before Next.js 16) runs before a matching page loads.
// It is only the FIRST check: every page, Server Action and Route Handler checks
// the session and role again on the server before touching the database.
//
// It only READS the signed session cookie (getToken verifies and decodes the JWT).
// It never writes the cookie, so a link prefetch that finishes after "Log out"
// cannot bring the old session back.

const LOGGED_IN_ONLY = ["/dashboard", "/checkout", "/admin", "/barista"];
const GUEST_ONLY = ["/login", "/register"];

const startsWithAny = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    // On https (Vercel) Auth.js uses the "__Secure-" cookie name.
    secureCookie: request.nextUrl.protocol === "https:",
  });
  const role = token?.role;

  // 1. Logged out → /login?callbackUrl=<the page they wanted>
  if (!token && startsWithAny(pathname, LOGGED_IN_ONLY)) {
    const loginUrl = new URL("/login", request.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Logged-in users do not need the login / register pages.
  if (token && startsWithAny(pathname, GUEST_ONLY)) {
    return NextResponse.redirect(new URL(homeForRole(role), request.nextUrl.origin));
  }

  // 3. Role checks → show the 403 page (the URL stays the same).
  if (token && startsWithAny(pathname, ["/admin"]) && role !== "ADMIN") {
    return NextResponse.rewrite(new URL("/403", request.nextUrl.origin), { status: 403 });
  }
  if (token && startsWithAny(pathname, ["/barista"]) && role !== "ADMIN" && role !== "BARISTA") {
    return NextResponse.rewrite(new URL("/403", request.nextUrl.origin), { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/barista/:path*", "/checkout", "/login", "/register"],
};
