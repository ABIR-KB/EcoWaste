import { LotStatus, Material } from "@prisma/client";
import { z } from "zod";

export const userListQuerySchema = z.object({
  q: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(120).optional(),
  ),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type UserListQuery = z.infer<typeof userListQuerySchema>;

export const toggleUserSchema = z.object({
  isActive: z.boolean(),
});

export type ToggleUserInput = z.infer<typeof toggleUserSchema>;

export const lotListQuerySchema = z.object({
  material: z.enum(Material).optional(),
  status: z.enum(LotStatus).optional(),
  q: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(120).optional(),
  ),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type LotListQuery = z.infer<typeof lotListQuerySchema>;

export const adminLotIdSchema = z.coerce
  .number()
  .int()
  .positive("Invalid lot id");

export const adminUserIdSchema = z.coerce
  .number()
  .int()
  .positive("Invalid user id");
