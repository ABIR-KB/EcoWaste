import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "Officer dashboard",
};

export default function OfficerDashboardPage() {
  return (
    <PagePlaceholder
      title="Officer dashboard"
      eyebrow="Officer area"
      description="Monitor marketplace activity, users and lots from one place."
      nextTask="T7"
    />
  );
}
