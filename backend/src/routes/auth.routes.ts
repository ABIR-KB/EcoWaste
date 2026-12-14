import { Router } from "express";

import { loginSchema, registerSchema } from "../features/auth/schema.js";
import { authenticateUser, registerUser } from "../features/auth/service.js";
import { clearSession, signSession } from "../lib/auth.js";
import { asyncHandler } from "../lib/http.js";

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (request, response) => {
    const input = registerSchema.parse(request.body ?? {});
    const user = await registerUser(input);

    response.status(201).json({ user });
  }),
);

authRouter.post(
  "/login",
  asyncHandler(async (request, response) => {
    const input = loginSchema.parse(request.body ?? {});
    const user = await authenticateUser(input);

    await signSession(response, { userId: user.id, role: user.role });

    response.json({ user });
  }),
);

authRouter.post(
  "/logout",
  asyncHandler(async (_request, response) => {
    clearSession(response);
    response.json({ ok: true });
  }),
);
