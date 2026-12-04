"use client";

// Client Component: useActionState shows the error message returned by the
// loginAction Server Action (empty fields, wrong password) without a page reload.

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import type { ActionState } from "@/data/types";
import Field from "./Field";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

export default function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <FormMessage message={state.message} />
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
      <Field label="Email" name="email" type="email" defaultValue={state.values?.email} error={state.errors?.email} placeholder="you@example.com" autoComplete="email" />
      <Field label="Password" name="password" type="password" error={state.errors?.password} autoComplete="current-password" />
      <SubmitButton fullWidth pendingText="Logging in...">
        Log In
      </SubmitButton>
      <p className="text-center text-sm text-stone-600">
        New here?{" "}
        <Link href="/register" className="font-semibold text-amber-800 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
