"use server";

import { getStopsBySlugs } from "@/lib/queries";
import { stopSlugsSchema } from "@/lib/validation";

export type ResolvedStopData = {
  slug: string;
  nameEn: string;
  categoryName: string;
  latitude: number;
  longitude: number;
};

export async function fetchStopsBySlugsAction(
  slugs: string[],
): Promise<ResolvedStopData[]> {
  const parsed = stopSlugsSchema.safeParse(slugs);
  if (!parsed.success || parsed.data.length === 0) {
    return [];
  }

  const rows = await getStopsBySlugs(parsed.data);
  return rows.map((row) => ({
    slug: row.slug,
    nameEn: row.nameEn,
    categoryName: row.category.name,
    latitude: row.latitude,
    longitude: row.longitude,
  }));
}
