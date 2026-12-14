import { cookies } from "next/headers";

import type { User } from "@/lib/types";

const BACKEND_URL = (
  process.env.BACKEND_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

/**
 * Reads the signed-in user from the API during server rendering.
 *
 * The browser only holds the httpOnly `ecowaste_session` cookie for the
 * frontend origin; this helper forwards that incoming cookie to
 * `GET /api/me` on the Express API and returns the user, or null when the
 * visitor is signed out or the API cannot be reached.
 */
export async function getSession(): Promise<User | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");

  if (!cookie) {
    return null;
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/me`, {
      headers: { cookie },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { user?: User };
    return data.user ?? null;
  } catch {
    return null;
  }
}
