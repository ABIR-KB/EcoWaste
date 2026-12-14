import { Role } from "@prisma/client";
import type { Request, RequestHandler, Response } from "express";
import { jwtVerify, SignJWT } from "jose";

import { ApiError } from "./http.js";

export const SESSION_COOKIE = "ecowaste_session";
const SESSION_MAX_AGE = 60 * 60 * 24;
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const SESSION_SECRET =
  process.env.JWT_SECRET ?? process.env.AUTH_SECRET;

if (IS_PRODUCTION && !SESSION_SECRET) {
  throw new Error("JWT_SECRET (or AUTH_SECRET) must be set in production");
}

export type Session = {
  userId: number;
  role: Role;
};

declare global {
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}

function secret(): Uint8Array {
  return new TextEncoder().encode(
    SESSION_SECRET ?? "ecowaste-development-secret-change-me",
  );
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: IS_PRODUCTION,
  path: "/",
};

/** Signs the session and writes it to the httpOnly auth cookie. */
export async function signSession(
  response: Response,
  session: Session,
): Promise<string> {
  const token = await new SignJWT({ role: session.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(session.userId))
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secret());

  response.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_MAX_AGE * 1000,
  });

  return token;
}

export async function getSession(
  request: Request,
): Promise<Session | null> {
  const token: unknown = request.cookies?.[SESSION_COOKIE];

  if (typeof token !== "string" || token.length === 0) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
    });
    const userId = Number(payload.sub);
    const role = payload.role;

    if (
      !Number.isInteger(userId) ||
      (role !== Role.USER && role !== Role.OFFICER)
    ) {
      return null;
    }

    return { userId, role };
  } catch {
    return null;
  }
}

/** Middleware: verifies the cookie and attaches req.session, or throws 401. */
export const requireAuth: RequestHandler = async (request, _response, next) => {
  const session = await getSession(request);

  if (!session) {
    throw new ApiError(401, "Authentication required");
  }

  request.session = session;
  next();
};

/** Middleware: must run after requireAuth. Throws 403 for other roles. */
export function requireRole(allowed: Role | Role[]): RequestHandler {
  const roles = Array.isArray(allowed) ? allowed : [allowed];

  return (request, _response, next) => {
    const session = request.session;

    if (!session) {
      throw new ApiError(401, "Authentication required");
    }

    if (!roles.includes(session.role)) {
      throw new ApiError(403, "You do not have permission to do this");
    }

    next();
  };
}

export function clearSession(response: Response): void {
  response.cookie(SESSION_COOKIE, "", {
    ...cookieOptions,
    maxAge: 0,
  });
}
