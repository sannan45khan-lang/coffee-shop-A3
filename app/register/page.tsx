import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { oauthProviders } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import { homeForRole } from "@/lib/roles";
import RegisterForm from "@/components/RegisterForm";
import OAuthButtons from "@/components/OAuthButtons";

export const metadata: Metadata = { title: "Create Account", description: "Create a Brew Haven account." };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-amber-100">
        <h1 className="text-center text-3xl font-bold text-amber-950">Create your account</h1>
        <p className="mb-6 mt-1 text-center text-stone-600">Order ahead and skip the queue.</p>
        <RegisterForm />
        <OAuthButtons providers={oauthProviders} />
      </div>
    </div>
  );
}
