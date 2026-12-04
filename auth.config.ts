import type { NextAuthConfig } from "next-auth";

// Base Auth.js settings: login page, JWT sessions and how the session object
// is built. auth.ts adds the providers and the database callbacks.
export const authConfig = {
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 }, // 7 days
  trustHost: true,
  providers: [], // added in auth.ts
  callbacks: {
    // Copy our own fields from the JWT into the session object.
    session({ session, token }) {
      if (token.id) session.user.id = token.id;
      if (token.role) session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthConfig;
