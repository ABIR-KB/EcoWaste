import { Router } from "express";

import { getLotTimeline } from "../features/events/service.js";
import {
  createLotSchema,
  lotIdSchema,
  marketplaceQuerySchema,
  updateLotSchema,
} from "../features/lots/schema.js";
import {
  createLot,
  getLotDetail,
  listLots,
  listMyLots,
  removeLot,
  updateLot,
} from "../features/lots/service.js";
import { requireAuth } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

export const lotsRouter = Router();

lotsRouter.use(requireAuth);

lotsRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const input = marketplaceQuerySchema.parse(request.query);
    const result = await listLots(input);

    response.json(result);
  }),
);

lotsRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const input = createLotSchema.parse(request.body ?? {});
    const lot = await createLot(request.session!.userId, input);

    response.status(201).json({ lot });
  }),
);

lotsRouter.get(
  "/mine",
  asyncHandler(async (request, response) => {
    const lots = await listMyLots(request.session!.userId);

    response.json({ lots });
  }),
);

lotsRouter.get(
  "/:id/timeline",
  asyncHandler(async (request, response) => {
    const lotId = lotIdSchema.parse(request.params.id);
    const events = await getLotTimeline(lotId);

    response.json({ events });
  }),
);

lotsRouter.get(
  "/:id",
  asyncHandler(async (request, response) => {
    const lotId = lotIdSchema.parse(request.params.id);
    const lot = await getLotDetail(lotId);

    response.json({ lot });
  }),
);

lotsRouter.patch(
  "/:id",
  asyncHandler(async (request, response) => {
    const lotId = lotIdSchema.parse(request.params.id);
    const input = updateLotSchema.parse(request.body ?? {});
    const lot = await updateLot(request.session!.userId, lotId, input);

    response.json({ lot });
  }),
);

lotsRouter.delete(
  "/:id",
  asyncHandler(async (request, response) => {
    const lotId = lotIdSchema.parse(request.params.id);
    const lot = await removeLot(request.session!.userId, lotId);

    response.json({ lot });
  }),
);
