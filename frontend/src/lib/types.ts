/**
 * API response types for the frontend.
 *
 * The Express API in `backend/` is the source of truth. These string unions
 * mirror the Prisma enums, so the browser never needs `@prisma/client`.
 */

export type Role = "USER" | "OFFICER";

export type Material =
  | "PLASTIC"
  | "PAPER"
  | "CARDBOARD"
  | "METAL"
  | "GLASS"
  | "OTHER";

export type LotStatus = "AVAILABLE" | "RESERVED" | "SOLD" | "REMOVED";

export type OrderStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export type EventType =
  | "LOT_CREATED"
  | "LABEL_CONFIRMED"
  | "LABEL_CORRECTED"
  | "LABEL_SET_MANUALLY"
  | "LOT_UPDATED"
  | "LOT_REMOVED"
  | "ORDER_PLACED"
  | "HANDOVER_CONFIRMED"
  | "ORDER_CANCELLED";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

/** A lot as returned by `GET /api/lots/mine` and the create/edit endpoints. */
export type Lot = {
  id: number;
  material: Material;
  quantity: number;
  unit: string;
  location: string;
  photoPath: string | null;
  aiLabel: Material | null;
  aiConfidence: number | null;
  status: LotStatus;
  createdAt: string;
  updatedAt: string;
};

/** A card in the marketplace feed (`GET /api/lots`). */
export type MarketplaceLot = {
  id: number;
  material: Material;
  quantity: number;
  unit: string;
  location: string;
  photoPath: string | null;
  status: LotStatus;
  createdAt: string;
  sellerName: string;
};

/** A lot detail (`GET /api/lots/[id]`). */
export type LotDetail = MarketplaceLot & {
  sellerId: number;
  aiLabel: Material | null;
  aiConfidence: number | null;
  updatedAt: string;
};

export type OrderLot = {
  id: number;
  material: Material;
  quantity: number;
  unit: string;
  location: string;
  photoPath: string | null;
  status: LotStatus;
};

export type Order = {
  id: number;
  status: OrderStatus;
  createdAt: string;
  completedAt: string | null;
  lot: OrderLot;
  otherPartyName: string;
};

export type MyOrdersMode = "buyer" | "seller";

export type LotEvent = {
  id: number;
  type: EventType;
  note: string;
  actorName: string;
  createdAt: string;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};

export type ClassifyResponse = {
  photoPath: string;
  aiLabel: Material | null;
  aiConfidence: number;
  stub: boolean;
};

export type AdminStats = {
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

export type AdminUser = User & {
  isActive: boolean;
  createdAt: string;
  lotCount: number;
};

export type AdminLot = {
  id: number;
  material: Material;
  quantity: number;
  unit: string;
  location: string;
  status: LotStatus;
  sellerName: string;
  createdAt: string;
};
