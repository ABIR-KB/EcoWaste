import type { Metadata } from "next";

import { MyOrdersView } from "@/features/orders/components/my-orders-view";

export const metadata: Metadata = {
  title: "My orders",
};

export default function MyOrdersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-semibold text-eco-700">Reservations</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-950">
          My orders
        </h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          Track the lots you reserved, confirm handovers as a seller, or cancel
          an order while it is pending.
        </p>
      </div>
      <MyOrdersView />
    </div>
  );
}
