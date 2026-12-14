import { Router } from "express";

import {
  createOrderSchema,
  myOrdersQuerySchema,
  orderIdSchema,
} from "../features/orders/schema.js";
import {
  cancelOrder,
  confirmHandover,
  listMyOrders,
  placeOrder,
} from "../features/orders/service.js";
import { requireAuth } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const input = createOrderSchema.parse(request.body ?? {});
    const order = await placeOrder(request.session!.userId, input);

    response.status(201).json({ order });
  }),
);

ordersRouter.get(
  "/mine",
  asyncHandler(async (request, response) => {
    const input = myOrdersQuerySchema.parse(request.query);
    const orders = await listMyOrders(request.session!.userId, input.as);

    response.json({ orders });
  }),
);

ordersRouter.patch(
  "/:id/confirm-handover",
  asyncHandler(async (request, response) => {
    const orderId = orderIdSchema.parse(request.params.id);
    const order = await confirmHandover(request.session!.userId, orderId);

    response.json({ order });
  }),
);

ordersRouter.patch(
  "/:id/cancel",
  asyncHandler(async (request, response) => {
    const orderId = orderIdSchema.parse(request.params.id);
    const order = await cancelOrder(request.session!.userId, orderId);

    response.json({ order });
  }),
);
