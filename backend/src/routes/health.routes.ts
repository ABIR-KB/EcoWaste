import { Router } from "express";

import { asyncHandler } from "../lib/http.js";

export const healthRouter = Router();

healthRouter.get(
  "/",
  asyncHandler(async (_request, response) => {
    response.json({
      status: "ok",
      service: "ecowaste",
      timestamp: new Date().toISOString(),
    });
  }),
);
