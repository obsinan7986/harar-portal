import { z } from "zod";

/**
 * Rough bounding box for the Harar / Harar Jugol area.
 * IMPORTANT: Verify and refine these bounds against the actual map later.
 */
export const HARAR_BOUNDS = {
  minLat: 9.2,
  maxLat: 9.45,
  minLng: 42.0,
  maxLng: 42.3,
} as const;

export function isInsideHararBounds(
  latitude: number,
  longitude: number,
): boolean {
  return (
    latitude >= HARAR_BOUNDS.minLat &&
    latitude <= HARAR_BOUNDS.maxLat &&
    longitude >= HARAR_BOUNDS.minLng &&
    longitude <= HARAR_BOUNDS.maxLng
  );
}

const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const optionalTrimmedText = (maxLength = 1000) =>
  z.string().trim().max(maxLength).optional();

const worldLatitudeSchema = z
  .number({ error: "Latitude must be a number" })
  .refine((value) => Number.isFinite(value), "Latitude must be a valid number")
  .min(-90, "Latitude must be between -90 and 90")
  .max(90, "Latitude must be between -90 and 90");

const worldLongitudeSchema = z
  .number({ error: "Longitude must be a number" })
  .refine(
    (value) => Number.isFinite(value),
    "Longitude must be a valid number",
  )
  .min(-180, "Longitude must be between -180 and 180")
  .max(180, "Longitude must be between -180 and 180");

const latitudeSchema = worldLatitudeSchema
  // Extra check: keep coordinates inside the rough Harar area (verify against the real map later).
  .refine(
    (lat) => lat >= HARAR_BOUNDS.minLat && lat <= HARAR_BOUNDS.maxLat,
    `Latitude must be inside the rough Harar area (${HARAR_BOUNDS.minLat} to ${HARAR_BOUNDS.maxLat})`,
  );

const longitudeSchema = worldLongitudeSchema
  // Extra check: keep coordinates inside the rough Harar area (verify against the real map later).
  .refine(
    (lng) => lng >= HARAR_BOUNDS.minLng && lng <= HARAR_BOUNDS.maxLng,
    `Longitude must be inside the rough Harar area (${HARAR_BOUNDS.minLng} to ${HARAR_BOUNDS.maxLng})`,
  );

const attractionBaseSchema = z.object({
  nameEn: z.string().trim().min(1, "Name is required").max(200),
  slug: optionalTrimmedText(200),
  categoryId: z.number().int().positive("Category is required"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Description must be 2000 characters or fewer"),
  history: optionalTrimmedText(5000),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  openingHours: optionalTrimmedText(300),
  entryFee: optionalTrimmedText(200),
  visitorRules: optionalTrimmedText(1000),
  source: optionalTrimmedText(300),
  status: statusSchema.optional(),
});

export const createAttractionSchema = attractionBaseSchema;
export const updateAttractionSchema = attractionBaseSchema.partial();

const facilityBaseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  categoryId: z.number().int().positive("Category is required"),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  phone: optionalTrimmedText(100),
  hours: optionalTrimmedText(300),
  priceRange: optionalTrimmedText(150),
  source: optionalTrimmedText(300),
  status: statusSchema.optional(),
});

export const createFacilitySchema = facilityBaseSchema;
export const updateFacilitySchema = facilityBaseSchema.partial();

export const adminAttractionSchema = z
  .object({
    nameEn: z.string().trim().min(1, "Name is required").max(200),
    slug: z
      .string()
      .trim()
      .min(1, "Slug is required")
      .max(200)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must use lowercase letters, numbers, and hyphens only",
      ),
    categoryId: z.number().int().positive("Category is required"),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(2000, "Description must be 2000 characters or fewer"),
    history: optionalTrimmedText(5000),
    latitude: worldLatitudeSchema,
    longitude: worldLongitudeSchema,
    openingHours: optionalTrimmedText(300),
    entryFee: optionalTrimmedText(200),
    visitorRules: optionalTrimmedText(1000),
    source: optionalTrimmedText(300),
    status: statusSchema,
    verifiedAt: z.date().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "PUBLISHED" && !data.source?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["source"],
        message: "A source is required before publishing.",
      });
    }
  });

export const adminFacilitySchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(200),
    categoryId: z.number().int().positive("Category is required"),
    latitude: worldLatitudeSchema,
    longitude: worldLongitudeSchema,
    phone: optionalTrimmedText(100),
    hours: optionalTrimmedText(300),
    priceRange: optionalTrimmedText(150),
    source: optionalTrimmedText(300),
    status: statusSchema,
    verifiedAt: z.date().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "PUBLISHED" && !data.source?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["source"],
        message: "A source is required before publishing.",
      });
    }
  });

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(80, "Category name must be 80 characters or fewer"),
  type: z.enum(["ATTRACTION", "FACILITY"]),
});

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGES_PER_ATTRACTION = 6;

export const imageUploadSchema = z.object({
  alt: z
    .string()
    .trim()
    .min(1, "Alt text is required")
    .max(200, "Alt text must be 200 characters or fewer"),
});

export const ALLOWED_NEARBY_RADII = [250, 500, 1000, 2000] as const;

export const nearbyQuerySchema = z.object({
  lat: worldLatitudeSchema,
  lng: worldLongitudeSchema,
  radius: z
    .number()
    .int()
    .refine(
      (value): value is (typeof ALLOWED_NEARBY_RADII)[number] =>
        (ALLOWED_NEARBY_RADII as readonly number[]).includes(value),
      "Radius must be 250, 500, 1000, or 2000 metres",
    )
    .default(500),
  type: z.enum(["all", "attraction", "facility"]).default("all"),
  categoryId: z.number().int().positive().optional(),
});

/**
 * Extended Harar bounding box for POST /api/route so the endpoint cannot be used
 * as an open worldwide routing proxy. Please confirm these bounds on the map later.
 */
export const EXTENDED_HARAR_BOUNDS = {
  minLat: 9.15,
  maxLat: 9.5,
  minLng: 41.95,
  maxLng: 42.35,
} as const;

const routePointSchema = z.object({
  latitude: worldLatitudeSchema.refine(
    (lat) =>
      lat >= EXTENDED_HARAR_BOUNDS.minLat &&
      lat <= EXTENDED_HARAR_BOUNDS.maxLat,
    `Latitude must be inside the Harar area (${EXTENDED_HARAR_BOUNDS.minLat} to ${EXTENDED_HARAR_BOUNDS.maxLat})`,
  ),
  longitude: worldLongitudeSchema.refine(
    (lng) =>
      lng >= EXTENDED_HARAR_BOUNDS.minLng &&
      lng <= EXTENDED_HARAR_BOUNDS.maxLng,
    `Longitude must be inside the Harar area (${EXTENDED_HARAR_BOUNDS.minLng} to ${EXTENDED_HARAR_BOUNDS.maxLng})`,
  ),
});

export const routeRequestSchema = z.object({
  from: routePointSchema,
  to: routePointSchema,
});

export const planRouteRequestSchema = z.object({
  points: z
    .array(routePointSchema)
    .min(2, "At least 2 points are required to calculate a route")
    .max(10, "Maximum 10 points allowed per plan route request"),
});

export const stopSlugsSchema = z
  .array(z.string().trim().min(1).max(200))
  .max(10, "Maximum 10 stops allowed");

export type CreateAttractionInput = z.infer<typeof createAttractionSchema>;
export type UpdateAttractionInput = z.infer<typeof updateAttractionSchema>;
export type CreateFacilityInput = z.infer<typeof createFacilitySchema>;
export type UpdateFacilityInput = z.infer<typeof updateFacilitySchema>;
export type AdminAttractionInput = z.infer<typeof adminAttractionSchema>;
export type AdminFacilityInput = z.infer<typeof adminFacilitySchema>;
export type CategoryFormInput = z.infer<typeof categorySchema>;
export type NearbyQueryInput = z.infer<typeof nearbyQuerySchema>;
export type RouteRequestInput = z.infer<typeof routeRequestSchema>;
export type PlanRouteRequestInput = z.infer<typeof planRouteRequestSchema>;
