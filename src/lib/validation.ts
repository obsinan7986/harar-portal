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

const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);

const optionalTrimmedText = (maxLength = 1000) =>
  z.string().trim().max(maxLength).optional();

const latitudeSchema = z
  .number()
  .min(-90, "Latitude must be between -90 and 90")
  .max(90, "Latitude must be between -90 and 90")
  // Extra check: keep coordinates inside the rough Harar area (verify against the real map later).
  .refine(
    (lat) => lat >= HARAR_BOUNDS.minLat && lat <= HARAR_BOUNDS.maxLat,
    `Latitude must be inside the rough Harar area (${HARAR_BOUNDS.minLat} to ${HARAR_BOUNDS.maxLat})`,
  );

const longitudeSchema = z
  .number()
  .min(-180, "Longitude must be between -180 and 180")
  .max(180, "Longitude must be between -180 and 180")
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

export type CreateAttractionInput = z.infer<typeof createAttractionSchema>;
export type UpdateAttractionInput = z.infer<typeof updateAttractionSchema>;
export type CreateFacilityInput = z.infer<typeof createFacilitySchema>;
export type UpdateFacilityInput = z.infer<typeof updateFacilitySchema>;
