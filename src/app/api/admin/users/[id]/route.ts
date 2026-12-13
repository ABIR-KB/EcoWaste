import { Role } from "@prisma/client";

import { toggleUser } from "@/features/admin/service";
import { adminUserIdSchema, toggleUserSchema } from "@/features/admin/schema";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/http";

export const PATCH = route<{ id: string }>(async (request, { params }) => {
  const session = await requireRole(Role.OFFICER);
  const targetId = adminUserIdSchema.parse((await params).id);
  const input = toggleUserSchema.parse(await request.json().catch(() => ({})));
  const user = await toggleUser(session.userId, targetId, input);
  return { user };
});
