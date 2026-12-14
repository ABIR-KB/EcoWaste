/**
 * Frontend response types for the admin dashboard.
 * The server-side implementation lives in backend/src/features/admin.
 */

export type DashboardStats = {
  users: number;
  activeUsers: number;
  lots: number;
  availableLots: number;
  orders: number;
  pendingOrders: number;
  kgByMaterial: { material: string; kg: number }[];
  lotsByMaterial: { material: string; count: number }[];
  lotsByStatus: { status: string; count: number }[];
  ordersByStatus: { status: string; count: number }[];
  lotsPerDay: { date: string; count: number }[];
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lotCount: number;
};

export type AdminLot = {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  location: string;
  status: string;
  sellerName: string;
  createdAt: string;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};
