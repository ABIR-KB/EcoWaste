import { NextResponse } from "next/server";

import { createOrderSchema } from "@/features/orders/schema";
import { placeOrder } from "@/features/orders/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async (request) => {
  const session = await requireAuth();
  const input = createOrderSchema.parse(
    await request.json().catch(() => ({})),
  );
  const order = await placeOrder(session.userId, input);

  return NextResponse.json({ order }, { status: 201 });
});
