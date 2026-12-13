import { NextResponse } from "next/server";

import { createLotSchema, marketplaceQuerySchema } from "@/features/lots/schema";
import { createLot, listLots } from "@/features/lots/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async (request) => {
  await requireAuth();
  const input = marketplaceQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  return listLots(input);
});

export const POST = route(async (request) => {
  const session = await requireAuth();
  const input = createLotSchema.parse(
    await request.json().catch(() => ({})),
  );
  const lot = await createLot(session.userId, input);

  return NextResponse.json({ lot }, { status: 201 });
});
