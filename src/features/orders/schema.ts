import { z } from "zod";

export const createOrderSchema = z.object({
  lotId: z.coerce.number().int().positive("Invalid lot id"),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderIdSchema = z.coerce
  .number()
  .int()
  .positive("Invalid order id");

export const myOrdersQuerySchema = z.object({
  as: z.enum(["buyer", "seller"]).default("buyer"),
});

export type MyOrdersQueryInput = z.infer<typeof myOrdersQuerySchema>;
