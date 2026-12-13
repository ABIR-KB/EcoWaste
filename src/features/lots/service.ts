import { EventType, LotStatus, type Lot as PrismaLot } from "@prisma/client";

import { MATERIAL_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { logEvent } from "@/features/events/service";
import type { CreateLotInput, UpdateLotInput } from "./schema";
import type { LotView } from "./types";

function toLotView(lot: PrismaLot): LotView {
  return {
    id: lot.id,
    material: lot.material,
    quantity: lot.quantity,
    unit: lot.unit,
    location: lot.location,
    photoPath: lot.photoPath,
    aiLabel: lot.aiLabel,
    aiConfidence: lot.aiConfidence,
    status: lot.status,
    createdAt: lot.createdAt.toISOString(),
    updatedAt: lot.updatedAt.toISOString(),
  };
}

function quantityLabel(quantity: number): string {
  return Number.isInteger(quantity)
    ? String(quantity)
    : String(Number(quantity.toFixed(3)));
}

export async function createLot(
  sellerId: number,
  input: CreateLotInput,
): Promise<LotView> {
  return prisma.$transaction(async (tx) => {
    const lot = await tx.lot.create({
      data: {
        sellerId,
        material: input.material,
        quantity: input.quantity,
        unit: input.unit,
        location: input.location,
        photoPath: input.photoPath ?? null,
        aiLabel: input.aiLabel ?? null,
        aiConfidence: input.aiConfidence ?? null,
      },
    });

    const materialLabel = MATERIAL_LABELS[lot.material];

    await logEvent(
      tx,
      lot.id,
      EventType.LOT_CREATED,
      sellerId,
      `Listed ${quantityLabel(lot.quantity)} ${lot.unit} of ${materialLabel} at ${lot.location}.`,
    );

    if (lot.aiLabel === null) {
      await logEvent(
        tx,
        lot.id,
        EventType.LABEL_SET_MANUALLY,
        sellerId,
        `Material set manually to ${materialLabel}.`,
      );
    } else if (lot.aiLabel === lot.material) {
      await logEvent(
        tx,
        lot.id,
        EventType.LABEL_CONFIRMED,
        sellerId,
        `Confirmed the AI suggestion: ${materialLabel}.`,
      );
    } else {
      await logEvent(
        tx,
        lot.id,
        EventType.LABEL_CORRECTED,
        sellerId,
        `Corrected the AI suggestion from ${MATERIAL_LABELS[lot.aiLabel]} to ${materialLabel}.`,
      );
    }

    return toLotView(lot);
  });
}

export async function listMyLots(sellerId: number): Promise<LotView[]> {
  const lots = await prisma.lot.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
  });

  return lots.map(toLotView);
}

export async function updateLot(
  userId: number,
  lotId: number,
  input: UpdateLotInput,
): Promise<LotView> {
  return prisma.$transaction(async (tx) => {
    const lot = await tx.lot.findUnique({ where: { id: lotId } });

    if (!lot) {
      throw new ApiError(404, "Lot not found");
    }

    if (lot.sellerId !== userId) {
      throw new ApiError(403, "You can only edit your own lots");
    }

    if (lot.status !== LotStatus.AVAILABLE) {
      throw new ApiError(409, "Only available lots can be edited");
    }

    const data: { quantity?: number; location?: string } = {};

    if (input.quantity !== undefined) {
      data.quantity = input.quantity;
    }

    if (input.location !== undefined) {
      data.location = input.location;
    }

    const { count } = await tx.lot.updateMany({
      where: { id: lotId, sellerId: userId, status: LotStatus.AVAILABLE },
      data,
    });

    if (count !== 1) {
      throw new ApiError(409, "This lot is no longer available to edit");
    }

    const changes: string[] = [];

    if (input.quantity !== undefined) {
      changes.push(
        `quantity to ${quantityLabel(input.quantity)} ${lot.unit}`,
      );
    }

    if (input.location !== undefined) {
      changes.push(`location to ${input.location}`);
    }

    await logEvent(
      tx,
      lotId,
      EventType.LOT_UPDATED,
      userId,
      `Updated ${changes.join(" and ")}.`,
    );

    const updated = await tx.lot.findUniqueOrThrow({ where: { id: lotId } });
    return toLotView(updated);
  });
}

export async function removeLot(
  userId: number,
  lotId: number,
): Promise<LotView> {
  return prisma.$transaction(async (tx) => {
    const lot = await tx.lot.findUnique({ where: { id: lotId } });

    if (!lot) {
      throw new ApiError(404, "Lot not found");
    }

    if (lot.sellerId !== userId) {
      throw new ApiError(403, "You can only remove your own lots");
    }

    if (lot.status !== LotStatus.AVAILABLE) {
      throw new ApiError(409, "Only available lots can be removed");
    }

    const { count } = await tx.lot.updateMany({
      where: { id: lotId, sellerId: userId, status: LotStatus.AVAILABLE },
      data: { status: LotStatus.REMOVED },
    });

    if (count !== 1) {
      throw new ApiError(409, "This lot is no longer available to remove");
    }

    await logEvent(
      tx,
      lotId,
      EventType.LOT_REMOVED,
      userId,
      `Removed listing ${quantityLabel(lot.quantity)} ${lot.unit} of ${MATERIAL_LABELS[lot.material]} at ${lot.location}.`,
    );

    const removed = await tx.lot.findUniqueOrThrow({ where: { id: lotId } });
    return toLotView(removed);
  });
}
