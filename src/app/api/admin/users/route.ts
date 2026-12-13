import { Role } from "@prisma/client";

import { listUsers } from "@/features/admin/service";
import { userListQuerySchema } from "@/features/admin/schema";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async (request) => {
  await requireRole(Role.OFFICER);
  const input = userListQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  return listUsers(input);
});
