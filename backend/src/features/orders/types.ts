import type { LotStatus, Material, OrderStatus } from "@prisma/client";

export type OrderLotSummary = {
  id: number;
  material: Material;
  quantity: number;
  unit: string;
  location: string;
  photoPath: string | null;
  status: LotStatus;
};

export type OrderView = {
  id: number;
  status: OrderStatus;
  createdAt: string;
  completedAt: string | null;
  lot: OrderLotSummary;
  otherPartyName: string;
};

export type MyOrdersMode = "buyer" | "seller";
