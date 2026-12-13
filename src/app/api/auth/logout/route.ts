import { clearSession } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async () => {
  await clearSession();
  return { ok: true };
});
