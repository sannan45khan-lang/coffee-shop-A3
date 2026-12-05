import { NextResponse } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/api";
import { DuplicateEmailError, registerUser } from "@/lib/users";
import { fieldErrors, registerSchema } from "@/lib/validation";

// POST /api/register  – public. Creates a CUSTOMER account with a bcrypt-hashed password.
export async function POST(request: Request) {
  try {
    const parsed = registerSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError("Invalid input.", 400, fieldErrors(parsed.error));

    const user = await registerUser(parsed.data);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateEmailError) return jsonError(error.message, 409);
    return serverError(error);
  }
}
