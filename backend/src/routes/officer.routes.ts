import { Role } from "@prisma/client";
import { Router } from "express";

import { getDashboardStats } from "../features/admin/service.js";
import { requireAuth, requireRole } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

/** Legacy alias kept for the existing officer dashboard client. */
export const officerRouter = Router();

officerRouter.use(requireAuth, requireRole(Role.OFFICER));

officerRouter.get(
  "/stats",
  asyncHandler(async (_request, response) => {
    const stats = await getDashboardStats();

    response.json(stats);
  }),
);
