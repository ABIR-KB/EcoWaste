import type { Metadata } from "next";

import { DashboardView } from "@/features/admin/components/dashboard-view";

export const metadata: Metadata = {
  title: "Officer dashboard — EcoWaste",
};

export default function OfficerDashboardPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Dashboard</h1>
        <p className="mt-1 text-sm text-stone-500">
          Platform overview and activity charts.
        </p>
      </div>
      <DashboardView />
    </div>
  );
}
