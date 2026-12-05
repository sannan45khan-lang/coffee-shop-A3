import NextAuth, { CredentialsSignin } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { prisma } from "./lib/prisma";
import { loginSchema } from "./lib/validation";

// Email + password login. authorize() runs on the server only.
const credentials = Credentials({
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" },
  },
  async authorize(raw) {
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) throw new CredentialsSignin();

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    // OAuth-only users have no password, so they cannot log in this way.
    if (!user || !user.password) throw new CredentialsSignin();

    const passwordOk = await bcrypt.compare(parsed.data.password, user.password);
    if (!passwordOk) throw new CredentialsSignin();

    // Only safe fields go into the session, never the hash.
    return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
  },
});

// OAuth providers are only switched on when their keys are in .env,
// so the app still works for someone who has not set them up.
const providers: Provider[] = [credentials];
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);

export const oauthProviders = providers
  .filter((p) => p !== credentials)
  .map((p) => (p === GitHub ? { id: "github", name: "GitHub" } : { id: "google", name: "Google" }));

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,

    // OAuth login: make sure there is a matching User row (role CUSTOMER).
    async signIn({ user, account }) {
      if (account?.provider === "credentials") return true;
      if (!user.email) return false;

      await prisma.user.upsert({
        where: { email: user.email.toLowerCase() },
        update: {},
        create: {
          email: user.email.toLowerCase(),
          name: user.name ?? user.email.split("@")[0],
          image: user.image,
        },
      });
      return true;
    },

    // Runs when the JWT is created (user is set) and on every later request.
    async jwt({ token, user, account }) {
      if (user) {
        if (account?.provider === "credentials") {
          token.id = user.id;
          token.role = user.role;
        } else if (user.email) {
          const dbUser = await prisma.user.findUnique({
            where: { email: user.email.toLowerCase() },
            select: { id: true, role: true },
          });
          token.id = dbUser?.id;
          token.role = dbUser?.role;
        }
      }
      return token;
    },
  },
});
