import { Role } from "@prisma/client";

import { getDashboardStats } from "@/features/admin/service";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async () => {
  await requireRole(Role.OFFICER);
  return getDashboardStats();
});
