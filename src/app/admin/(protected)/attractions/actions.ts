"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  ensureUniqueAttractionSlug,
  extractFieldErrors,
  parseNumberField,
  parseOptionalDate,
  type FormActionState,
} from "@/lib/admin-helpers";
import { prisma } from "@/lib/db";
import {
  detectImageType,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_ATTRACTION,
  storage,
} from "@/lib/storage";
import { adminAttractionSchema, imageUploadSchema } from "@/lib/validation";

function parseAttractionFormData(formData: FormData) {
  const verifiedParsed = parseOptionalDate(formData.get("verifiedAt"));
  return {
    verifiedInvalid: verifiedParsed.invalid,
    payload: {
      nameEn: String(formData.get("nameEn") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      categoryId: parseNumberField(formData.get("categoryId")),
      description: String(formData.get("description") ?? ""),
      history: String(formData.get("history") ?? "") || undefined,
      latitude: parseNumberField(formData.get("latitude")),
      longitude: parseNumberField(formData.get("longitude")),
      openingHours: String(formData.get("openingHours") ?? "") || undefined,
      entryFee: String(formData.get("entryFee") ?? "") || undefined,
      visitorRules: String(formData.get("visitorRules") ?? "") || undefined,
      source: String(formData.get("source") ?? "") || undefined,
      status: String(formData.get("status") ?? "DRAFT"),
      verifiedAt: verifiedParsed.value,
    },
  };
}

function revalidatePublicAttractionPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/attractions");
  revalidatePath("/map");
  if (slug) {
    revalidatePath(`/attractions/${slug}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/attractions");
}

export async function createAttractionAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const { verifiedInvalid, payload } = parseAttractionFormData(formData);
  if (verifiedInvalid) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { verifiedAt: "Please enter a valid date." },
    };
  }

  const candidateSlug = await ensureUniqueAttractionSlug(
    payload.slug.trim() || payload.nameEn,
  );
  const parsed = adminAttractionSchema.safeParse({
    ...payload,
    slug: candidateSlug,
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, type: "ATTRACTION" },
    select: { id: true },
  });
  if (!category) {
    return {
      error: "Please choose a valid attraction category.",
      fieldErrors: { categoryId: "Invalid attraction category." },
    };
  }

  const created = await prisma.attraction.create({
    data: {
      nameEn: parsed.data.nameEn,
      slug: parsed.data.slug,
      categoryId: parsed.data.categoryId,
      description: parsed.data.description,
      history: parsed.data.history || null,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      openingHours: parsed.data.openingHours || null,
      entryFee: parsed.data.entryFee || null,
      visitorRules: parsed.data.visitorRules || null,
      source: parsed.data.source || null,
      status: parsed.data.status,
      verifiedAt: parsed.data.verifiedAt ?? null,
    },
    select: { id: true, slug: true },
  });

  revalidatePublicAttractionPaths(created.slug);
  redirect(
    `/admin/attractions/${created.id}/edit?message=${encodeURIComponent("Attraction created. You can now upload images.")}`,
  );
}

export async function updateAttractionAction(
  attractionId: number,
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const existing = await prisma.attraction.findUnique({
    where: { id: attractionId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    return { error: "Attraction not found." };
  }

  const { verifiedInvalid, payload } = parseAttractionFormData(formData);
  if (verifiedInvalid) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { verifiedAt: "Please enter a valid date." },
    };
  }

  const candidateSlug = await ensureUniqueAttractionSlug(
    payload.slug.trim() || payload.nameEn,
    attractionId,
  );
  const parsed = adminAttractionSchema.safeParse({
    ...payload,
    slug: candidateSlug,
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, type: "ATTRACTION" },
    select: { id: true },
  });
  if (!category) {
    return {
      error: "Please choose a valid attraction category.",
      fieldErrors: { categoryId: "Invalid attraction category." },
    };
  }

  await prisma.attraction.update({
    where: { id: attractionId },
    data: {
      nameEn: parsed.data.nameEn,
      slug: parsed.data.slug,
      categoryId: parsed.data.categoryId,
      description: parsed.data.description,
      history: parsed.data.history || null,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      openingHours: parsed.data.openingHours || null,
      entryFee: parsed.data.entryFee || null,
      visitorRules: parsed.data.visitorRules || null,
      source: parsed.data.source || null,
      status: parsed.data.status,
      verifiedAt: parsed.data.verifiedAt ?? null,
    },
  });

  revalidatePublicAttractionPaths(existing.slug);
  revalidatePublicAttractionPaths(parsed.data.slug);
  revalidatePath(`/admin/attractions/${attractionId}/edit`);

  return { success: "Attraction saved." };
}

export async function deleteAttractionAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parseNumberField(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect(
      `/admin/attractions?error=${encodeURIComponent("Invalid attraction ID.")}`,
    );
  }

  const attraction = await prisma.attraction.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      images: { select: { url: true } },
    },
  });

  if (!attraction) {
    redirect(
      `/admin/attractions?error=${encodeURIComponent("Attraction not found.")}`,
    );
  }

  for (const image of attraction.images) {
    await storage.delete(image.url);
  }

  await prisma.attraction.delete({ where: { id } });

  revalidatePublicAttractionPaths(attraction.slug);
  redirect(
    `/admin/attractions?message=${encodeURIComponent("Attraction deleted.")}`,
  );
}

export async function uploadAttractionImageAction(
  attractionId: number,
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const attraction = await prisma.attraction.findUnique({
    where: { id: attractionId },
    select: {
      id: true,
      slug: true,
      _count: { select: { images: true } },
    },
  });

  if (!attraction) {
    return { error: "Attraction not found." };
  }

  if (attraction._count.images >= MAX_IMAGES_PER_ATTRACTION) {
    return {
      error: `Maximum ${MAX_IMAGES_PER_ATTRACTION} images allowed per attraction.`,
    };
  }

  const altRaw = String(formData.get("alt") ?? "");
  const altParsed = imageUploadSchema.safeParse({ alt: altRaw });
  if (!altParsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: extractFieldErrors(altParsed.error),
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return {
      error: "Please choose an image file to upload.",
      fieldErrors: { file: "Image file is required." },
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      error: "Image file must be 2 MB or smaller.",
      fieldErrors: { file: "File exceeds the 2 MB maximum size." },
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const format = detectImageType(buffer);
  if (!format) {
    return {
      error: "Invalid file type. Only JPEG, PNG, or WebP images are allowed.",
      fieldErrors: {
        file: "Unsupported or invalid file signature (must be JPEG, PNG, or WebP).",
      },
    };
  }

  const saved = await storage.save(buffer, format);

  await prisma.image.create({
    data: {
      url: saved.url,
      alt: altParsed.data.alt,
      attractionId,
    },
  });

  revalidatePublicAttractionPaths(attraction.slug);
  revalidatePath(`/admin/attractions/${attractionId}/edit`);

  return { success: "Image uploaded." };
}

export async function deleteAttractionImageAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const imageId = parseNumberField(formData.get("imageId"));
  const attractionId = parseNumberField(formData.get("attractionId"));

  if (!Number.isInteger(imageId) || !Number.isInteger(attractionId)) {
    return;
  }

  const image = await prisma.image.findFirst({
    where: { id: imageId, attractionId },
    select: {
      id: true,
      url: true,
      attraction: { select: { slug: true } },
    },
  });

  if (!image) {
    return;
  }

  await storage.delete(image.url);
  await prisma.image.delete({ where: { id: image.id } });

  revalidatePublicAttractionPaths(image.attraction.slug);
  revalidatePath(`/admin/attractions/${attractionId}/edit`);
}

export async function setFirstAttractionImageAction(
  formData: FormData,
): Promise<void> {
  await requireAdmin();

  const imageId = parseNumberField(formData.get("imageId"));
  const attractionId = parseNumberField(formData.get("attractionId"));

  if (!Number.isInteger(imageId) || !Number.isInteger(attractionId)) {
    return;
  }

  const images = await prisma.image.findMany({
    where: { attractionId },
    orderBy: { id: "asc" },
    select: {
      id: true,
      url: true,
      alt: true,
      attraction: { select: { slug: true } },
    },
  });

  if (images.length < 2) {
    return;
  }

  const first = images[0];
  const selected = images.find((img) => img.id === imageId);
  if (!first || !selected || first.id === selected.id) {
    return;
  }

  // Swap URL and alt text so the chosen image becomes images[0] without schema changes.
  await prisma.$transaction([
    prisma.image.update({
      where: { id: first.id },
      data: { url: selected.url, alt: selected.alt },
    }),
    prisma.image.update({
      where: { id: selected.id },
      data: { url: first.url, alt: first.alt },
    }),
  ]);

  revalidatePublicAttractionPaths(first.attraction.slug);
  revalidatePath(`/admin/attractions/${attractionId}/edit`);
}
