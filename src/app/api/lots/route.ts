import { NextResponse } from "next/server";

import { createLotSchema } from "@/features/lots/schema";
import { createLot } from "@/features/lots/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async (request) => {
  const session = await requireAuth();
  const input = createLotSchema.parse(
    await request.json().catch(() => ({})),
  );
  const lot = await createLot(session.userId, input);

  return NextResponse.json({ lot }, { status: 201 });
});
