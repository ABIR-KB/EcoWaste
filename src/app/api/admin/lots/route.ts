import { Role } from "@prisma/client";

import { listAdminLots } from "@/features/admin/service";
import { lotListQuerySchema } from "@/features/admin/schema";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async (request) => {
  await requireRole(Role.OFFICER);
  const input = lotListQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  return listAdminLots(input);
});
