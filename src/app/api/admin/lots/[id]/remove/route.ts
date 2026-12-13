import { Role } from "@prisma/client";

import { removeAdminLot } from "@/features/admin/service";
import { adminLotIdSchema } from "@/features/admin/schema";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/http";

export const PATCH = route<{ id: string }>(async (_request, { params }) => {
  const session = await requireRole(Role.OFFICER);
  const lotId = adminLotIdSchema.parse((await params).id);
  const lot = await removeAdminLot(session.userId, lotId);
  return { lot };
});
