"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth";

export type LoginActionState = {
  error?: string;
};

export async function loginAdminAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email or password is incorrect" };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/admin",
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email or password is incorrect" };
    }
    // Re-throw Next.js redirect errors so successful sign-in navigates to /admin.
    throw error;
  }
}

export async function logoutAdminAction(): Promise<void> {
  await signOut({ redirectTo: "/admin/login" });
}
