import { CategoryType, Status } from "../generated/prisma/client";
import { prisma } from "./db";

/**
 * In production, drafts are never shown on public pages regardless of SHOW_DRAFTS.
 * In development/test, SHOW_DRAFTS=true allows viewing DRAFT records.
 */
export function shouldIncludeDrafts(): boolean {
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  return process.env.SHOW_DRAFTS === "true";
}

function getPublicStatusFilter() {
  return shouldIncludeDrafts() ? undefined : Status.PUBLISHED;
}

export type AttractionFilters = {
  q?: string;
  categoryId?: number;
};

export async function getAttractions(filters: AttractionFilters = {}) {
  const query = filters.q?.trim();
  const categoryId =
    typeof filters.categoryId === "number" &&
    Number.isInteger(filters.categoryId) &&
    filters.categoryId > 0
      ? filters.categoryId
      : undefined;
  const status = getPublicStatusFilter();

  return prisma.attraction.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(query
        ? {
            nameEn: {
              contains: query,
              mode: "insensitive",
            },
          }
        : {}),
    },
    orderBy: { nameEn: "asc" },
    select: {
      id: true,
      slug: true,
      nameEn: true,
      description: true,
      latitude: true,
      longitude: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      images: {
        take: 1,
        orderBy: { id: "asc" },
        select: {
          url: true,
          alt: true,
        },
      },
    },
  });
}

export async function getAttractionBySlug(slug: string) {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return null;
  }
  const status = getPublicStatusFilter();

  return prisma.attraction.findFirst({
    where: {
      slug: cleanSlug,
      ...(status ? { status } : {}),
    },
    select: {
      id: true,
      slug: true,
      nameEn: true,
      description: true,
      history: true,
      latitude: true,
      longitude: true,
      openingHours: true,
      entryFee: true,
      visitorRules: true,
      verifiedAt: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      images: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          url: true,
          alt: true,
        },
      },
    },
  });
}

export async function getFacilities() {
  const status = getPublicStatusFilter();

  return prisma.facility.findMany({
    where: status ? { status } : undefined,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      latitude: true,
      longitude: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function getFacilityById(id: number) {
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  const status = getPublicStatusFilter();

  return prisma.facility.findFirst({
    where: {
      id,
      ...(status ? { status } : {}),
    },
    select: {
      id: true,
      name: true,
      latitude: true,
      longitude: true,
      phone: true,
      hours: true,
      priceRange: true,
      verifiedAt: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function getStopsBySlugs(slugs: string[]) {
  const cleanSlugs = Array.from(
    new Set(slugs.map((s) => s.trim()).filter(Boolean)),
  ).slice(0, 10);

  if (cleanSlugs.length === 0) {
    return [];
  }

  const status = getPublicStatusFilter();

  return prisma.attraction.findMany({
    where: {
      slug: { in: cleanSlugs },
      ...(status ? { status } : {}),
    },
    select: {
      id: true,
      slug: true,
      nameEn: true,
      latitude: true,
      longitude: true,
      category: {
        select: {
          name: true,
        },
      },
    },
  });
}

export async function getCategories(type?: CategoryType) {
  return prisma.category.findMany({
    where: type ? { type } : undefined,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      type: true,
    },
  });
}

export type AttractionListItem = Awaited<ReturnType<typeof getAttractions>>[number];
export type AttractionDetailItem = NonNullable<
  Awaited<ReturnType<typeof getAttractionBySlug>>
>;
export type FacilityListItem = Awaited<ReturnType<typeof getFacilities>>[number];
export type CategoryItem = Awaited<ReturnType<typeof getCategories>>[number];
