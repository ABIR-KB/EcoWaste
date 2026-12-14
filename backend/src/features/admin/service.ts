import { EventType, LotStatus, Role, type Prisma } from "@prisma/client";

import { logEvent } from "../events/service.js";
import { MATERIAL_LABELS } from "../../lib/constants.js";
import { prisma } from "../../lib/db.js";
import { ApiError } from "../../lib/http.js";
import type {
  LotListQuery,
  ToggleUserInput,
  UserListQuery,
} from "./schema.js";

// ─── Types ───────────────────────────────────────────────────────────────────

export type DashboardStats = {
  users: number;
  activeUsers: number;
  lots: number;
  availableLots: number;
  orders: number;
  pendingOrders: number;
  kgByMaterial: { material: string; kg: number }[];
  lotsByMaterial: { material: string; count: number }[];
  lotsByStatus: { status: string; count: number }[];
  ordersByStatus: { status: string; count: number }[];
  lotsPerDay: { date: string; count: number }[];
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lotCount: number;
};

export type AdminLot = {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  location: string;
  status: string;
  sellerName: string;
  createdAt: string;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};

// ─── getDashboardStats ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);
  fourteenDaysAgo.setUTCHours(0, 0, 0, 0);

  const [
    users,
    activeUsers,
    lots,
    availableLots,
    orders,
    pendingOrders,
    allLots,
    allOrders,
    recentLots,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.lot.count(),
    prisma.lot.count({ where: { status: "AVAILABLE" } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.lot.groupBy({ by: ["material", "status"], _sum: { quantity: true }, _count: { id: true } }),
    prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
    prisma.lot.findMany({
      where: { createdAt: { gte: fourteenDaysAgo } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  // kg by material — sum across all statuses except REMOVED
  const kgMap = new Map<string, number>();
  const countMap = new Map<string, number>();

  for (const row of allLots) {
    if (row.material) {
      const kg = kgMap.get(row.material) ?? 0;
      kgMap.set(row.material, kg + (row._sum.quantity ?? 0));
      const cnt = countMap.get(row.material) ?? 0;
      countMap.set(row.material, cnt + (row._count.id ?? 0));
    }
  }

  const kgByMaterial = [...kgMap.entries()].map(([material, kg]) => ({
    material: MATERIAL_LABELS[material as keyof typeof MATERIAL_LABELS] ?? material,
    kg: Math.round(kg * 100) / 100,
  }));

  const lotsByMaterial = [...countMap.entries()].map(([material, count]) => ({
    material: MATERIAL_LABELS[material as keyof typeof MATERIAL_LABELS] ?? material,
    count,
  }));

  // lots by status
  const statusCountMap = new Map<string, number>();
  for (const row of allLots) {
    const s = row.status;
    statusCountMap.set(s, (statusCountMap.get(s) ?? 0) + (row._count.id ?? 0));
  }
  const lotsByStatus = [...statusCountMap.entries()].map(([status, count]) => ({
    status,
    count,
  }));

  // orders by status
  const ordersByStatus = allOrders.map((row) => ({
    status: row.status,
    count: row._count.id,
  }));

  // lots per day — last 14 days with zero-fill
  const dayCounts = new Map<string, number>();
  for (let d = 0; d < 14; d++) {
    const day = new Date(fourteenDaysAgo);
    day.setUTCDate(day.getUTCDate() + d);
    dayCounts.set(day.toISOString().slice(0, 10), 0);
  }
  for (const lot of recentLots) {
    const key = lot.createdAt.toISOString().slice(0, 10);
    if (dayCounts.has(key)) {
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
    }
  }
  const lotsPerDay = [...dayCounts.entries()].map(([date, count]) => ({
    date,
    count,
  }));

  return {
    users,
    activeUsers,
    lots,
    availableLots,
    orders,
    pendingOrders,
    kgByMaterial,
    lotsByMaterial,
    lotsByStatus,
    ordersByStatus,
    lotsPerDay,
  };
}

// ─── listUsers ────────────────────────────────────────────────────────────────

export async function listUsers(
  input: UserListQuery,
): Promise<PaginatedResult<AdminUser>> {
  const where: Prisma.UserWhereInput = input.q
    ? {
        OR: [
          { name: { contains: input.q, mode: "insensitive" } },
          { email: { contains: input.q, mode: "insensitive" } },
        ],
      }
    : {};

  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { lots: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      isActive: r.isActive,
      createdAt: r.createdAt.toISOString(),
      lotCount: r._count.lots,
    })),
    total,
    page: input.page,
    pages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

// ─── toggleUser ───────────────────────────────────────────────────────────────

export async function toggleUser(
  officerId: number,
  targetId: number,
  input: ToggleUserInput,
): Promise<AdminUser> {
  if (officerId === targetId) {
    throw new ApiError(403, "Officers cannot change their own active status");
  }

  const user = await prisma.user.findUnique({ where: { id: targetId } });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.role === Role.OFFICER) {
    throw new ApiError(403, "Officer accounts cannot be deactivated here");
  }

  const updated = await prisma.user.update({
    where: { id: targetId },
    data: { isActive: input.isActive },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { lots: true } },
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: updated.role,
    isActive: updated.isActive,
    createdAt: updated.createdAt.toISOString(),
    lotCount: updated._count.lots,
  };
}

// ─── listLots ─────────────────────────────────────────────────────────────────

export async function listAdminLots(
  input: LotListQuery,
): Promise<PaginatedResult<AdminLot>> {
  const where: Prisma.LotWhereInput = {
    ...(input.material ? { material: input.material } : {}),
    ...(input.status ? { status: input.status } : {}),
    ...(input.q
      ? { location: { contains: input.q, mode: "insensitive" } }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.lot.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      select: {
        id: true,
        material: true,
        quantity: true,
        unit: true,
        location: true,
        status: true,
        createdAt: true,
        seller: { select: { name: true } },
      },
    }),
    prisma.lot.count({ where }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      material: r.material,
      quantity: r.quantity,
      unit: r.unit,
      location: r.location,
      status: r.status,
      sellerName: r.seller.name,
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page: input.page,
    pages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

// ─── removeAdminLot ───────────────────────────────────────────────────────────

export async function removeAdminLot(
  officerId: number,
  lotId: number,
): Promise<AdminLot> {
  return prisma.$transaction(async (tx) => {
    const lot = await tx.lot.findUnique({
      where: { id: lotId },
      select: {
        id: true,
        material: true,
        quantity: true,
        unit: true,
        location: true,
        status: true,
        createdAt: true,
        seller: { select: { name: true } },
      },
    });

    if (!lot) {
      throw new ApiError(404, "Lot not found");
    }

    if (lot.status === LotStatus.SOLD) {
      throw new ApiError(409, "Sold lots cannot be removed");
    }

    if (lot.status === LotStatus.REMOVED) {
      throw new ApiError(409, "Lot is already removed");
    }

    const { count } = await tx.lot.updateMany({
      where: { id: lotId, status: { not: LotStatus.SOLD } },
      data: { status: LotStatus.REMOVED },
    });

    if (count !== 1) {
      throw new ApiError(409, "Lot could not be removed");
    }

    const materialLabel =
      MATERIAL_LABELS[lot.material as keyof typeof MATERIAL_LABELS] ??
      lot.material;

    await logEvent(
      tx,
      lotId,
      EventType.LOT_REMOVED,
      officerId,
      `Removed by officer: ${lot.quantity} ${lot.unit} of ${materialLabel} at ${lot.location}.`,
    );

    return {
      id: lot.id,
      material: lot.material,
      quantity: lot.quantity,
      unit: lot.unit,
      location: lot.location,
      status: LotStatus.REMOVED,
      sellerName: lot.seller.name,
      createdAt: lot.createdAt.toISOString(),
    };
  });
}
