import { updateMeSchema } from "@/features/auth/schema";
import { getUser, updateUser } from "@/features/auth/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async () => {
  const session = await requireAuth();
  const user = await getUser(session.userId);

  return { user };
});

export const PATCH = route(async (request) => {
  const session = await requireAuth();
  const input = updateMeSchema.parse(
    await request.json().catch(() => ({})),
  );
  const user = await updateUser(session.userId, input);

  return { user };
});
