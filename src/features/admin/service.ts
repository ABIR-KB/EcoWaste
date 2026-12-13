import { prisma } from "@/lib/db";

export type DashboardStats = {
  users: number;
  activeUsers: number;
  lots: number;
  availableLots: number;
  orders: number;
  pendingOrders: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    users,
    activeUsers,
    lots,
    availableLots,
    orders,
    pendingOrders,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.lot.count(),
    prisma.lot.count({ where: { status: "AVAILABLE" } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);

  return {
    users,
    activeUsers,
    lots,
    availableLots,
    orders,
    pendingOrders,
  };
}
