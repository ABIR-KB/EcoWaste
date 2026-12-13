import type { Lot as PrismaLot } from "@prisma/client";

export type LotView = Omit<
  PrismaLot,
  "sellerId" | "createdAt" | "updatedAt"
> & {
  createdAt: string;
  updatedAt: string;
};

type LotCardFields = Pick<
  PrismaLot,
  | "id"
  | "material"
  | "quantity"
  | "unit"
  | "location"
  | "photoPath"
  | "status"
>;

export type MarketplaceLot = LotCardFields & {
  createdAt: string;
  sellerName: string;
};

export type MarketplaceResult = {
  items: MarketplaceLot[];
  total: number;
  page: number;
  pages: number;
};

export type LotDetail = MarketplaceLot &
  Pick<PrismaLot, "aiLabel" | "aiConfidence" | "sellerId"> & {
    updatedAt: string;
  };
