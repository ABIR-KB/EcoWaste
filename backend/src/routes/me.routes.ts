import { Router } from "express";

import { updateMeSchema } from "../features/auth/schema.js";
import { getUser, updateUser } from "../features/auth/service.js";
import { requireAuth } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const user = await getUser(request.session!.userId);

    response.json({ user });
  }),
);

meRouter.patch(
  "/",
  asyncHandler(async (request, response) => {
    const input = updateMeSchema.parse(request.body ?? {});
    const user = await updateUser(request.session!.userId, input);

    response.json({ user });
  }),
);
