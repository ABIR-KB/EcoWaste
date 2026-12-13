import type { EventType } from "@prisma/client";

export type TimelineEvent = {
  id: number;
  type: EventType;
  note: string;
  actorName: string;
  createdAt: string;
};
