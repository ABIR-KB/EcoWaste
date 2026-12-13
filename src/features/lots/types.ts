import type { Lot as PrismaLot } from "@prisma/client";

export type LotView = Omit<
  PrismaLot,
  "sellerId" | "createdAt" | "updatedAt"
> & {
  createdAt: string;
  updatedAt: string;
};
