import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: {
    index: false,
    follow: false,
  },
};

async function RedirectIfAuthenticated() {
  const session = await auth();
  if (session?.user?.role === "ADMIN") {
    redirect("/admin");
  }
  return null;
}

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <div className="rounded-xl border border-[#d7e2da] bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]">
          Admin
        </span>
        <h1 className="mt-2 text-2xl font-bold text-[#14221a]">
          Administrator sign in
        </h1>
        <p className="mt-1 text-sm text-[#42554a]">
          Sign in to manage attractions, facilities, and categories.
        </p>

        <LoginForm />
      </div>
    </div>
  );
}
