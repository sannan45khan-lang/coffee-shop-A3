"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { homeForRole, safeCallbackUrl } from "@/lib/roles";
import { DuplicateEmailError, registerUser } from "@/lib/users";
import { fieldErrors, formValues, loginSchema, registerSchema } from "@/lib/validation";
import type { ActionState } from "@/data/types";

// Server Action: create an account (password hashed with bcrypt), then log in.
export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  const values = formValues(formData, ["name", "email"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the errors below.", values };

  try {
    await registerUser(parsed.data);
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      return { errors: { email: error.message }, message: "Please fix the errors below.", values };
    }
    console.error("[register]", error);
    return { message: "Could not create your account. Please try again." };
  }

  await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirect: false });
  redirect("/dashboard");
}

// Server Action: email + password login through the Auth.js Credentials provider.
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const values = formValues(formData, ["email"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fill in both fields.", values };

  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) return { message: "Invalid email or password.", values };
    throw error;
  }

  // Send the user back to the page they wanted, or to their own dashboard.
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { role: true } });
  redirect(safeCallbackUrl(formData.get("callbackUrl")?.toString(), homeForRole(user?.role)));
}

// Server Action: OAuth login (GitHub / Google).
export async function oauthLoginAction(formData: FormData) {
  const provider = formData.get("provider")?.toString();
  if (provider !== "github" && provider !== "google") return;
  await signIn(provider, { redirectTo: safeCallbackUrl(formData.get("callbackUrl")?.toString(), "/dashboard") });
}

// Server Action: end the session and go back to the home page.
export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
