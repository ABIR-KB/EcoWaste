import type { EventType, LotEvent, Prisma } from "@prisma/client";

import { prisma } from "../../lib/db.js";
import { ApiError } from "../../lib/http.js";
import type { TimelineEvent } from "./types.js";

/**
 * Records a lot lifecycle event. Always call this inside the same
 * transaction as the lot/order state change it describes. Events are
 * append-only: there are no update or delete helpers for them.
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

export async function getLotTimeline(
  lotId: number,
): Promise<TimelineEvent[]> {
  const lot = await prisma.lot.findUnique({
    where: { id: lotId },
    select: { id: true },
  });

  if (!lot) {
    throw new ApiError(404, "Lot not found");
  }

  const events = await prisma.lotEvent.findMany({
    where: { lotId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      type: true,
      note: true,
      createdAt: true,
      actor: { select: { name: true } },
    },
  });

  return events.map((event) => ({
    id: event.id,
    type: event.type,
    note: event.note,
    actorName: event.actor.name,
    createdAt: event.createdAt.toISOString(),
  }));
}

