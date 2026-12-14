import type {
  EventType,
  LotStatus,
  Material,
  OrderStatus,
} from "@/lib/types";

export const MATERIAL_LABELS = {
  PLASTIC: "Plastic",
  PAPER: "Paper",
  CARDBOARD: "Cardboard",
  METAL: "Metal",
  GLASS: "Glass",
  OTHER: "Other",
} as const satisfies Record<Material, string>;

export const LOT_STATUS_LABELS = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  REMOVED: "Removed",
} as const satisfies Record<LotStatus, string>;

export const ORDER_STATUS_LABELS = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
} as const satisfies Record<OrderStatus, string>;

export const EVENT_TYPE_LABELS = {
  LOT_CREATED: "Lot created",
  LABEL_CONFIRMED: "AI label confirmed",
  LABEL_CORRECTED: "AI label corrected",
  LABEL_SET_MANUALLY: "Material set manually",
  LOT_UPDATED: "Lot updated",
  LOT_REMOVED: "Lot removed",
  ORDER_PLACED: "Order placed",
  HANDOVER_CONFIRMED: "Handover confirmed",
  ORDER_CANCELLED: "Order cancelled",
} as const satisfies Record<EventType, string>;

export const MATERIAL_BADGE_COLOURS = {
  PLASTIC: "bg-sky-100 text-sky-800",
  PAPER: "bg-amber-100 text-amber-800",
  CARDBOARD: "bg-orange-100 text-orange-800",
  METAL: "bg-slate-200 text-slate-800",
  GLASS: "bg-cyan-100 text-cyan-800",
  OTHER: "bg-stone-200 text-stone-800",
} as const satisfies Record<Material, string>;

export const LOT_STATUS_BADGE_COLOURS = {
  AVAILABLE: "bg-eco-100 text-eco-800",
  RESERVED: "bg-amber-100 text-amber-800",
  SOLD: "bg-blue-100 text-blue-800",
  REMOVED: "bg-stone-200 text-stone-700",
} as const satisfies Record<LotStatus, string>;

export const ORDER_STATUS_BADGE_COLOURS = {
  PENDING: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-eco-100 text-eco-800",
  CANCELLED: "bg-red-100 text-red-800",
} as const satisfies Record<OrderStatus, string>;

export const MATERIAL_OPTIONS = (
  Object.keys(MATERIAL_LABELS) as Material[]
).map((value) => ({ value, label: MATERIAL_LABELS[value] }));

export const LOT_STATUS_OPTIONS = (
  Object.keys(LOT_STATUS_LABELS) as LotStatus[]
).map((value) => ({ value, label: LOT_STATUS_LABELS[value] }));

export const ORDER_STATUS_OPTIONS = (
  Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]
).map((value) => ({ value, label: ORDER_STATUS_LABELS[value] }));
