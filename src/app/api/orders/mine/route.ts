import { myOrdersQuerySchema } from "@/features/orders/schema";
import { listMyOrders } from "@/features/orders/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async (request) => {
  const session = await requireAuth();
  const input = myOrdersQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  const orders = await listMyOrders(session.userId, input.as);

  return { orders };
});
