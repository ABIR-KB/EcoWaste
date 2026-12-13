import { lotIdSchema } from "@/features/lots/schema";
import { getLotTimeline } from "@/features/events/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route<{ id: string }>(async (_request, { params }) => {
  await requireAuth();
  const lotId = lotIdSchema.parse((await params).id);
  const events = await getLotTimeline(lotId);

  return { events };
});
