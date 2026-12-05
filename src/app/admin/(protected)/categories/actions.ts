"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parseNumberField } from "@/lib/admin-helpers";
import { prisma } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

function revalidateCategoryPaths() {
  revalidatePath("/attractions");
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/attractions");
  revalidatePath("/admin/facilities");
}

function redirectWith(params: { message?: string; error?: string }): never {
  const sp = new URLSearchParams();
  if (params.message) sp.set("message", params.message);
  if (params.error) sp.set("error", params.error);
  redirect(`/admin/categories?${sp.toString()}`);
}

export async function createCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ""),
  });

  if (!parsed.success) {
    redirectWith({
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    });
  }

  const existing = await prisma.category.findUnique({
    where: {
      name_type: {
        name: parsed.data.name,
        type: parsed.data.type,
      },
    },
    select: { id: true },
  });

  if (existing) {
    redirectWith({
      error: `Category "${parsed.data.name}" already exists for ${parsed.data.type.toLowerCase()}.`,
    });
  }

  await prisma.category.create({
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
    },
  });

  revalidateCategoryPaths();
  redirectWith({ message: `Category "${parsed.data.name}" added.` });
}

export async function renameCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parseNumberField(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) {
    redirectWith({ error: "Invalid category ID." });
  }

  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, type: true },
  });
  if (!existing) {
    redirectWith({ error: "Category not found." });
  }

  const parsed = categorySchema.safeParse({ name, type: existing.type });
  if (!parsed.success) {
    redirectWith({
      error: parsed.error.issues[0]?.message ?? "Invalid category name.",
    });
  }

  const duplicate = await prisma.category.findFirst({
    where: {
      name: parsed.data.name,
      type: existing.type,
      id: { not: id },
    },
    select: { id: true },
  });

  if (duplicate) {
    redirectWith({
      error: `Another ${existing.type.toLowerCase()} category named "${parsed.data.name}" already exists.`,
    });
  }

  await prisma.category.update({
    where: { id },
    data: { name: parsed.data.name },
  });

  revalidateCategoryPaths();
  redirectWith({ message: `Category renamed to "${parsed.data.name}".` });
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = parseNumberField(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirectWith({ error: "Invalid category ID." });
  }

  const category = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          attractions: true,
          facilities: true,
        },
      },
    },
  });

  if (!category) {
    redirectWith({ error: "Category not found." });
  }

  const usageCount = category._count.attractions + category._count.facilities;
  if (usageCount > 0) {
    redirectWith({
      error: `Cannot delete "${category.name}": it is currently used by ${usageCount} ${usageCount === 1 ? "record" : "records"}.`,
    });
  }

  await prisma.category.delete({ where: { id } });

  revalidateCategoryPaths();
  redirectWith({ message: `Category "${category.name}" deleted.` });
}
