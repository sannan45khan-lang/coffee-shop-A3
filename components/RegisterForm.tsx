"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import type { ActionState } from "@/data/types";
import Field from "./Field";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

// Client Component: shows field errors from the registerAction Server Action
// (empty fields, weak password, duplicate email).
export default function RegisterForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(registerAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <FormMessage message={state.message} />
      <Field label="Full Name" name="name" defaultValue={state.values?.name} error={state.errors?.name} placeholder="Ali Khan" autoComplete="name" />
      <Field label="Email" name="email" type="email" defaultValue={state.values?.email} error={state.errors?.email} placeholder="you@example.com" autoComplete="email" />
      <Field label="Password" name="password" type="password" error={state.errors?.password} autoComplete="new-password" />
      <Field label="Confirm Password" name="confirmPassword" type="password" error={state.errors?.confirmPassword} autoComplete="new-password" />
      <p className="-mt-2 text-xs text-stone-500">At least 8 characters, with a letter and a number.</p>
      <SubmitButton fullWidth pendingText="Creating account...">
        Create Account
      </SubmitButton>
      <p className="text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-amber-800 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
