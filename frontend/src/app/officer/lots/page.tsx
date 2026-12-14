import type { Metadata } from "next";

import { AdminLotsView } from "@/features/admin/components/admin-lots-view";

export const metadata: Metadata = {
  title: "Lots — Officer — EcoWaste",
};

export default function OfficerLotsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Lots</h1>
        <p className="mt-1 text-sm text-stone-500">
          All platform lots across every status. Remove a lot to hide it from
          the marketplace.
        </p>
      </div>
      <AdminLotsView />
    </div>
  );
}
