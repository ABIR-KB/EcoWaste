import { Role } from "@prisma/client";
import { Router } from "express";

import {
  adminLotIdSchema,
  adminUserIdSchema,
  lotListQuerySchema,
  toggleUserSchema,
  userListQuerySchema,
} from "../features/admin/schema.js";
import {
  getDashboardStats,
  listAdminLots,
  listUsers,
  removeAdminLot,
  toggleUser,
} from "../features/admin/service.js";
import { requireAuth, requireRole } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(Role.OFFICER));

adminRouter.get(
  "/stats",
  asyncHandler(async (_request, response) => {
    const stats = await getDashboardStats();

    response.json(stats);
  }),
);

adminRouter.get(
  "/users",
  asyncHandler(async (request, response) => {
    const input = userListQuerySchema.parse(request.query);
    const result = await listUsers(input);

    response.json(result);
  }),
);

adminRouter.patch(
  "/users/:id",
  asyncHandler(async (request, response) => {
    const targetId = adminUserIdSchema.parse(request.params.id);
    const input = toggleUserSchema.parse(request.body ?? {});
    const user = await toggleUser(
      request.session!.userId,
      targetId,
      input,
    );

    response.json({ user });
  }),
);

adminRouter.get(
  "/lots",
  asyncHandler(async (request, response) => {
    const input = lotListQuerySchema.parse(request.query);
    const result = await listAdminLots(input);

    response.json(result);
  }),
);

adminRouter.patch(
  "/lots/:id/remove",
  asyncHandler(async (request, response) => {
    const lotId = adminLotIdSchema.parse(request.params.id);
    const lot = await removeAdminLot(request.session!.userId, lotId);

    response.json({ lot });
  }),
);
