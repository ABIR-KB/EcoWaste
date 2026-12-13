import type { Material } from "@prisma/client";

export type ClassifyResponse = {
  photoPath: string;
  aiLabel: Material | null;
  aiConfidence: number;
  stub: boolean;
};
