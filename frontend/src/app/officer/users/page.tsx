import type { Metadata } from "next";

import { AdminUsersView } from "@/features/admin/components/admin-users-view";

export const metadata: Metadata = {
  title: "Users — Officer — EcoWaste",
};

export default function OfficerUsersPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Users</h1>
        <p className="mt-1 text-sm text-stone-500">
          Search and manage platform accounts.
        </p>
      </div>
      <AdminUsersView />
    </div>
  );
}
