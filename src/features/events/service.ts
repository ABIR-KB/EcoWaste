import type { EventType, LotEvent, Prisma } from "@prisma/client";

/**
 * Records a lot lifecycle event. Always call this inside the same
 * transaction as the lot/order state change it describes.
 */
export async function logEvent(
  tx: Prisma.TransactionClient,
  lotId: number,
  type: EventType,
  actorId: number,
  note: string,
): Promise<LotEvent> {
  return tx.lotEvent.create({
    data: {
      lotId,
      type,
      actorId,
      note,
    },
  });
}
