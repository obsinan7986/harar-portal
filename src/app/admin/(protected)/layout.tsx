import { Suspense } from "react";
import Link from "next/link";
import { logoutAdminAction } from "@/app/admin/login/actions";
import { requireAdmin } from "@/lib/auth";

const NAV_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/attractions", label: "Attractions" },
  { href: "/admin/facilities", label: "Facilities" },
  { href: "/admin/categories", label: "Categories" },
] as const;

async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6 rounded-xl border border-[#d7e2da] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d7e2da] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-[#14532d] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Admin
            </span>
            <span className="text-sm font-medium text-[#42554a]">
              Signed in as{" "}
              <strong className="text-[#14221a]">{admin.email}</strong>
            </span>
          </div>

          <form action={logoutAdminAction}>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#b45309] bg-[#fef3c7] px-4 text-sm font-semibold text-[#78350f] hover:bg-[#fde68a]"
            >
              Log out
            </button>
          </form>
        </div>

        <nav aria-label="Admin navigation" className="mt-3">
          <ul className="flex flex-wrap gap-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[#d7e2da] px-3.5 text-sm font-semibold text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {children}
    </div>
  );
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8" aria-busy="true">
          <div className="h-28 animate-pulse rounded-xl border border-[#d7e2da] bg-white" />
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
