import { lotIdSchema, updateLotSchema } from "@/features/lots/schema";
import { getLotDetail, removeLot, updateLot } from "@/features/lots/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route<{ id: string }>(async (_request, { params }) => {
  await requireAuth();
  const lotId = lotIdSchema.parse((await params).id);
  const lot = await getLotDetail(lotId);

  return { lot };
});

export const PATCH = route<{ id: string }>(async (request, { params }) => {
  const session = await requireAuth();
  const lotId = lotIdSchema.parse((await params).id);
  const input = updateLotSchema.parse(
    await request.json().catch(() => ({})),
  );
  const lot = await updateLot(session.userId, lotId, input);

  return { lot };
});

export const DELETE = route<{ id: string }>(async (_request, { params }) => {
  const session = await requireAuth();
  const lotId = lotIdSchema.parse((await params).id);
  const lot = await removeLot(session.userId, lotId);

  return { lot };
});
