import { loginSchema } from "@/features/auth/schema";
import { authenticateUser } from "@/features/auth/service";
import { signSession } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async (request) => {
  const input = loginSchema.parse(await request.json().catch(() => ({})));
  const user = await authenticateUser(input);

  await signSession({ userId: user.id, role: user.role });

  return { user };
});
