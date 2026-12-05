"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  extractFieldErrors,
  parseNumberField,
  parseOptionalDate,
  type FormActionState,
} from "@/lib/admin-helpers";
import { prisma } from "@/lib/db";
import { adminFacilitySchema } from "@/lib/validation";

function parseFacilityFormData(formData: FormData) {
  const verifiedParsed = parseOptionalDate(formData.get("verifiedAt"));
  return {
    verifiedInvalid: verifiedParsed.invalid,
    payload: {
      name: String(formData.get("name") ?? ""),
      categoryId: parseNumberField(formData.get("categoryId")),
      latitude: parseNumberField(formData.get("latitude")),
      longitude: parseNumberField(formData.get("longitude")),
      phone: String(formData.get("phone") ?? "") || undefined,
      hours: String(formData.get("hours") ?? "") || undefined,
      priceRange: String(formData.get("priceRange") ?? "") || undefined,
      source: String(formData.get("source") ?? "") || undefined,
      status: String(formData.get("status") ?? "DRAFT"),
      verifiedAt: verifiedParsed.value,
    },
  };
}

function revalidateFacilityPaths() {
  revalidatePath("/map");
  revalidatePath("/admin");
  revalidatePath("/admin/facilities");
}

export async function createFacilityAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const { verifiedInvalid, payload } = parseFacilityFormData(formData);
  if (verifiedInvalid) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { verifiedAt: "Please enter a valid date." },
    };
  }

  const parsed = adminFacilitySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, type: "FACILITY" },
    select: { id: true },
  });
  if (!category) {
    return {
      error: "Please choose a valid facility category.",
      fieldErrors: { categoryId: "Invalid facility category." },
    };
  }

  const created = await prisma.facility.create({
    data: {
      name: parsed.data.name,
      categoryId: parsed.data.categoryId,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      phone: parsed.data.phone || null,
      hours: parsed.data.hours || null,
      priceRange: parsed.data.priceRange || null,
      source: parsed.data.source || null,
      status: parsed.data.status,
      verifiedAt: parsed.data.verifiedAt ?? null,
    },
    select: { id: true },
  });

  revalidateFacilityPaths();
  redirect(
    `/admin/facilities/${created.id}/edit?message=${encodeURIComponent("Facility created.")}`,
  );
}

export async function updateFacilityAction(
  facilityId: number,
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const existing = await prisma.facility.findUnique({
    where: { id: facilityId },
    select: { id: true },
  });
  if (!existing) {
    return { error: "Facility not found." };
  }

  const { verifiedInvalid, payload } = parseFacilityFormData(formData);
  if (verifiedInvalid) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { verifiedAt: "Please enter a valid date." },
    };
  }

  const parsed = adminFacilitySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, type: "FACILITY" },
    select: { id: true },
  });
  if (!category) {
    return {
      error: "Please choose a valid facility category.",
      fieldErrors: { categoryId: "Invalid facility category." },
    };
  }

  await prisma.facility.update({
    where: { id: facilityId },
    data: {
      name: parsed.data.name,
      categoryId: parsed.data.categoryId,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      phone: parsed.data.phone || null,
      hours: parsed.data.hours || null,
      priceRange: parsed.data.priceRange || null,
      source: parsed.data.source || null,
      status: parsed.data.status,
      verifiedAt: parsed.data.verifiedAt ?? null,
    },
  });

  revalidateFacilityPaths();
  revalidatePath(`/admin/facilities/${facilityId}/edit`);

  return { success: "Facility saved." };
}

export async function deleteFacilityAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parseNumberField(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect(
      `/admin/facilities?error=${encodeURIComponent("Invalid facility ID.")}`,
    );
  }

  const existing = await prisma.facility.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    redirect(
      `/admin/facilities?error=${encodeURIComponent("Facility not found.")}`,
    );
  }

  await prisma.facility.delete({ where: { id } });

  revalidateFacilityPaths();
  redirect(
    `/admin/facilities?message=${encodeURIComponent("Facility deleted.")}`,
  );
}
