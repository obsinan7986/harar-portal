import { z } from "zod";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slug";

export type FormActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
};

export function extractFieldErrors(
  error: z.ZodError,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function parseOptionalDate(raw: FormDataEntryValue | null): {
  value: Date | null;
  invalid: boolean;
} {
  const str = typeof raw === "string" ? raw.trim() : "";
  if (!str) {
    return { value: null, invalid: false };
  }
  const parsed = new Date(`${str}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { value: null, invalid: true };
  }
  return { value: parsed, invalid: false };
}

export function formatDateInput(date: Date | null | undefined): string {
  if (!date) {
    return "";
  }
  return date.toISOString().slice(0, 10);
}

export function formatAdminDate(date: Date | null | undefined): string {
  if (!date) {
    return "Not yet verified";
  }
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
}

export function parseNumberField(raw: FormDataEntryValue | null): number {
  const str = typeof raw === "string" ? raw.trim() : "";
  if (!str) {
    return Number.NaN;
  }
  return Number(str);
}

export async function ensureUniqueAttractionSlug(
  rawInput: string,
  excludeId?: number,
): Promise<string> {
  const base = slugify(rawInput) || "attraction";
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.attraction.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}
