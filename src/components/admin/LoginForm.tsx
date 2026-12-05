"use client";

import { useActionState, useState } from "react";
import {
  loginAdminAction,
  type LoginActionState,
} from "@/app/admin/login/actions";

const initialState: LoginActionState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="mt-6 space-y-4" noValidate>
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {state.error}
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-[#14221a]"
        >
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-[#14221a]"
        >
          Password
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={isPending}
            className="min-h-[44px] flex-1 rounded-lg border border-[#d7e2da] bg-white px-3 text-sm text-[#14221a]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d7e2da] bg-[#f7f9f6] px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea]"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#14532d] px-4 text-sm font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
