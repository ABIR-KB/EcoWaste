import { orderIdSchema } from "@/features/orders/schema";
import { confirmHandover } from "@/features/orders/service";
import { requireAuth } from "@/lib/auth";
import { route } from "@/lib/http";

export const PATCH = route<{ id: string }>(async (_request, { params }) => {
  const session = await requireAuth();
  const orderId = orderIdSchema.parse((await params).id);
  const order = await confirmHandover(session.userId, orderId);

  return { order };
});
