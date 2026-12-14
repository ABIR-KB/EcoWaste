import {
  EventType,
  LotStatus,
  OrderStatus,
  type Material,
  type Prisma,
} from "@prisma/client";

import { logEvent } from "../events/service.js";
import { prisma } from "../../lib/db.js";
import { ApiError } from "../../lib/http.js";
import type { CreateOrderInput } from "./schema.js";
import type { MyOrdersMode, OrderView } from "./types.js";

type OrderRecord = {
  id: number;
  buyerId: number;
  status: OrderStatus;
  createdAt: Date;
  completedAt: Date | null;
  buyer: { id: number; name: string };
  lot: {
    id: number;
    sellerId: number;
    material: Material;
    quantity: number;
    unit: string;
    location: string;
    photoPath: string | null;
    status: LotStatus;
    seller: { id: number; name: string };
  };
};

const orderInclude = {
  buyer: { select: { id: true, name: true } },
  lot: {
    select: {
      id: true,
      sellerId: true,
      material: true,
      quantity: true,
      unit: true,
      location: true,
      photoPath: true,
      status: true,
      seller: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.OrderInclude;

function toOrderView(order: OrderRecord, viewerId: number): OrderView {
  return {
    id: order.id,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    completedAt: order.completedAt?.toISOString() ?? null,
    lot: {
      id: order.lot.id,
      material: order.lot.material,
      quantity: order.lot.quantity,
      unit: order.lot.unit,
      location: order.lot.location,
      photoPath: order.lot.photoPath,
      status: order.lot.status,
    },
    otherPartyName:
      order.buyer.id === viewerId
        ? order.lot.seller.name
        : order.buyer.name,
  };
}

export async function placeOrder(
  buyerId: number,
  input: CreateOrderInput,
): Promise<OrderView> {
  return prisma.$transaction(async (tx) => {
    const lot = await tx.lot.findUnique({
      where: { id: input.lotId },
      select: { id: true, sellerId: true, status: true },
    });

    if (!lot) {
      throw new ApiError(404, "Lot not found");
    }

    if (lot.sellerId === buyerId) {
      throw new ApiError(403, "You cannot order your own lot");
    }

    if (lot.status !== LotStatus.AVAILABLE) {
      throw new ApiError(409, "This lot is no longer available");
    }

    const { count } = await tx.lot.updateMany({
      where: { id: lot.id, status: LotStatus.AVAILABLE },
      data: { status: LotStatus.RESERVED },
    });

    if (count !== 1) {
      throw new ApiError(409, "This lot was just reserved by someone else");
    }

    const buyer = await tx.user.findUniqueOrThrow({
      where: { id: buyerId },
      select: { name: true },
    });

    const order = await tx.order.create({
      data: { lotId: lot.id, buyerId },
      include: orderInclude,
    });

    await logEvent(
      tx,
      lot.id,
      EventType.ORDER_PLACED,
      buyerId,
      `Order placed by ${buyer.name}.`,
    );

    return toOrderView(order, buyerId);
  });
}

export async function confirmHandover(
  sellerId: number,
  orderId: number,
): Promise<OrderView> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: orderInclude,
    });

    if (!order) {
      throw new ApiError(404, "Order not found");
    }

    if (order.lot.sellerId !== sellerId) {
      throw new ApiError(403, "Only the seller can confirm this handover");
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new ApiError(409, "Only pending orders can be completed");
    }

    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: OrderStatus.PENDING },
      data: { status: OrderStatus.COMPLETED, completedAt: new Date() },
    });

    if (count !== 1) {
      throw new ApiError(409, "This order is no longer pending");
    }

    const lotUpdate = await tx.lot.updateMany({
      where: { id: order.lot.id, status: LotStatus.RESERVED },
      data: { status: LotStatus.SOLD },
    });

    if (lotUpdate.count !== 1) {
      throw new ApiError(409, "This lot is no longer reserved");
    }

    await logEvent(
      tx,
      order.lot.id,
      EventType.HANDOVER_CONFIRMED,
      sellerId,
      `Handover confirmed by ${order.lot.seller.name}.`,
    );

    const updated = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: orderInclude,
    });

    return toOrderView(updated, sellerId);
  });
}

export async function cancelOrder(
  userId: number,
  orderId: number,
): Promise<OrderView> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: orderInclude,
    });

    if (!order) {
      throw new ApiError(404, "Order not found");
    }

    if (order.buyerId !== userId && order.lot.sellerId !== userId) {
      throw new ApiError(403, "Only the buyer or seller can cancel this order");
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new ApiError(409, "Only pending orders can be cancelled");
    }

    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: OrderStatus.PENDING },
      data: { status: OrderStatus.CANCELLED },
    });

    if (count !== 1) {
      throw new ApiError(409, "This order is no longer pending");
    }

    const lotUpdate = await tx.lot.updateMany({
      where: { id: order.lot.id, status: LotStatus.RESERVED },
      data: { status: LotStatus.AVAILABLE },
    });

    if (lotUpdate.count !== 1) {
      throw new ApiError(409, "This lot is no longer reserved");
    }

    const actorName =
      order.buyerId === userId
        ? order.buyer.name
        : order.lot.seller.name;

    await logEvent(
      tx,
      order.lot.id,
      EventType.ORDER_CANCELLED,
      userId,
      `Order cancelled by ${actorName}.`,
    );

    const updated = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: orderInclude,
    });

    return toOrderView(updated, userId);
  });
}

export async function listMyOrders(
  userId: number,
  mode: MyOrdersMode,
): Promise<OrderView[]> {
  const orders = await prisma.order.findMany({
    where:
      mode === "buyer"
        ? { buyerId: userId }
        : { lot: { sellerId: userId } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: orderInclude,
  });

  return orders.map((order) => toOrderView(order, userId));
}
