import { listMyLots } from "@/features/lots/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async () => {
  const session = await requireAuth();
  const lots = await listMyLots(session.userId);

  return { lots };
});
