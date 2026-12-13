import { z } from "zod";

const nameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(80, "Name must be 80 characters or fewer");

const emailSchema = z
  .email({ error: "Enter a valid email address" })
  .trim()
  .toLowerCase();

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateMeSchema = z
  .object({
    name: nameSchema.optional(),
    currentPassword: z.string().min(1, "Current password is required").optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.newPassword !== undefined,
    { message: "Nothing to update" },
  )
  .refine(
    (value) => !value.newPassword || value.currentPassword !== undefined,
    {
      message: "Current password is required to set a new password",
      path: ["currentPassword"],
    },
  )
  .refine(
    (value) => !value.currentPassword || value.newPassword !== undefined,
    {
      message: "New password is required when providing the current password",
      path: ["newPassword"],
    },
  );

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
