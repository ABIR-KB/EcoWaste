import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { jwtVerify, SignJWT } from "jose";

import { ApiError } from "@/lib/http";

export const SESSION_COOKIE = "ecowaste_session";
const SESSION_MAX_AGE = 60 * 60 * 24;
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const SESSION_SECRET =
  process.env.AUTH_SECRET ?? process.env.JWT_SECRET;

if (IS_PRODUCTION && !SESSION_SECRET) {
  throw new Error("AUTH_SECRET (or JWT_SECRET) must be set in production");
}

export type Session = {
  userId: number;
  role: Role;
};

function secret(): Uint8Array {
  return new TextEncoder().encode(
    SESSION_SECRET ?? "ecowaste-development-secret-change-me",
  );
}

/** Signs the session and writes it to the httpOnly auth cookie. */
export async function signSession(session: Session): Promise<string> {
  const token = await new SignJWT({ role: session.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(session.userId))
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secret());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return token;
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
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

export async function requireAuth(): Promise<Session> {
  const session = await getSession();

  if (!session) {
    throw new ApiError(401, "Authentication required");
  }

  return session;
}

export async function requireRole(
  allowed: Role | Role[],
): Promise<Session> {
  const session = await requireAuth();
  const roles = Array.isArray(allowed) ? allowed : [allowed];

  if (!roles.includes(session.role)) {
    throw new ApiError(403, "You do not have permission to do this");
  }

  return session;
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION,
    path: "/",
    maxAge: 0,
  });
}
