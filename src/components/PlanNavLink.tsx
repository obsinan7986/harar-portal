"use client";

import Link from "next/link";
import { usePlan } from "@/components/PlanProvider";

export function PlanNavLink() {
  const { count } = usePlan();

  return (
    <Link
      href="/plan"
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
    >
      <span>My plan</span>
      {count > 0 && (
        <span className="inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-[#14532d] px-1.5 py-0.5 text-xs font-bold leading-none text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
