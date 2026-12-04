import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { oauthProviders } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import { homeForRole } from "@/lib/roles";
import LoginForm from "@/components/LoginForm";
import OAuthButtons from "@/components/OAuthButtons";

export const metadata: Metadata = { title: "Log In", description: "Log in to order and track your drinks." };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "That email is already registered. Log in with your password.",
  AccessDenied: "Login was cancelled or denied.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // proxy.ts already redirects logged-in users; this is the second check.
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  const { callbackUrl, error } = await searchParams;
  const cb = typeof callbackUrl === "string" ? callbackUrl : undefined;
  const oauthError = typeof error === "string" ? (ERRORS[error] ?? "Login failed. Please try again.") : null;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-amber-100">
        <h1 className="text-center text-3xl font-bold text-amber-950">Welcome back ☕</h1>
        <p className="mb-6 mt-1 text-center text-stone-600">Log in to place and track your orders.</p>
        {cb && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Please log in to continue.</p>}
        {oauthError && <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">{oauthError}</p>}
        <LoginForm callbackUrl={cb} />
        <OAuthButtons providers={oauthProviders} callbackUrl={cb} />
      </div>
    </div>
  );
}
