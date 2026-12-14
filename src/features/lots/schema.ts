import { LotStatus, Material } from "@prisma/client";
import { z } from "zod";

const quantitySchema = z
  .number({ error: "Enter a quantity" })
  .positive("Quantity must be greater than 0");

const unitSchema = z
  .string()
  .trim()
  .min(1, "Unit is required")
  .max(20, "Unit must be 20 characters or fewer")
  .default("kg");

const locationSchema = z
  .string()
  .trim()
  .min(1, "Location is required")
  .max(120, "Location must be 120 characters or fewer");

const searchTextSchema = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().min(1).max(120).optional(),
);

const UPLOADED_PHOTO = /^\/api\/uploads\/[a-z0-9]+$/i;
const REMOTE_PHOTO = /^https:\/\/[^\s]+$/i;

const photoPathSchema = z
  .string()
  .max(500)
  .refine(
    (value) => UPLOADED_PHOTO.test(value) || REMOTE_PHOTO.test(value),
    "Photo path is invalid",
  );

export const createLotSchema = z.object({
  material: z.enum(Material, { error: "Choose a material" }),
  quantity: quantitySchema,
  unit: unitSchema,
  location: locationSchema,
  photoPath: photoPathSchema.nullable().optional(),
  aiLabel: z.enum(Material).nullable().optional(),
  aiConfidence: z.number().min(0).max(1).nullable().optional(),
});

export type CreateLotInput = z.infer<typeof createLotSchema>;

export const updateLotSchema = z
  .object({
    quantity: quantitySchema.optional(),
    location: locationSchema.optional(),
  })
  .refine(
    (value) => value.quantity !== undefined || value.location !== undefined,
    { message: "Nothing to update" },
  );

export type UpdateLotInput = z.infer<typeof updateLotSchema>;

export const marketplaceQuerySchema = z.object({
  material: z.enum(Material).optional(),
  location: searchTextSchema,
  q: searchTextSchema,
  status: z.enum(LotStatus).default(LotStatus.AVAILABLE),
  sort: z.enum(["newest", "quantity"]).default("newest"),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(12),
});

export type MarketplaceQueryInput = z.infer<typeof marketplaceQuerySchema>;

export const lotIdSchema = z.coerce
  .number()
  .int()
  .positive("Invalid lot id");
