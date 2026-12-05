"use client";

import { useState } from "react";
import { usePlan } from "@/components/PlanProvider";

export function AddToPlanButton({
  slug,
  name,
  compact = false,
}: {
  slug: string;
  name: string;
  compact?: boolean;
}) {
  const { hasStop, addStop, removeStop } = usePlan();
  const [feedback, setFeedback] = useState<{
    text: string;
    isWarning?: boolean;
  } | null>(null);

  const inPlan = hasStop(slug);

  function handleClick() {
    if (inPlan) {
      removeStop(slug);
      setFeedback({ text: "Removed from your plan." });
      return;
    }

    const result = addStop(slug);
    if (result.ok) {
      setFeedback({ text: "Added to your plan." });
    } else {
      setFeedback({
        text: result.message ?? "Could not add to plan.",
        isWarning: true,
      });
    }
  }

  return (
    <div className={compact ? "space-y-1" : "flex flex-col items-start gap-1"}>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={inPlan}
        aria-label={inPlan ? `Remove ${name} from plan` : `Add ${name} to plan`}
        className={
          compact
            ? inPlan
              ? "rounded border border-[#14532d] bg-[#e6f2ea] px-2 py-1 text-xs font-semibold text-[#14532d] hover:bg-[#d1e7d9]"
              : "rounded border border-[#b45309] bg-[#fef3c7] px-2 py-1 text-xs font-semibold text-[#78350f] hover:bg-[#fde68a]"
            : inPlan
              ? "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#14532d] bg-[#e6f2ea] px-4 text-sm font-semibold text-[#14532d] hover:bg-[#d1e7d9]"
              : "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#b45309] bg-[#fef3c7] px-4 text-sm font-semibold text-[#78350f] hover:bg-[#fde68a]"
        }
      >
        {inPlan ? "In your plan ✓ — Remove" : "Add to plan"}
      </button>

      {feedback && (
        <p
          role="status"
          className={
            feedback.isWarning
              ? "text-xs font-medium text-red-700"
              : "text-xs font-medium text-[#14532d]"
          }
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
