import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "Marketplace",
};

export default function MarketplacePage() {
  return (
    <PagePlaceholder
      title="Marketplace"
      eyebrow="User area"
      description="Browse recyclable materials listed by people nearby."
      nextTask="T4"
    />
  );
}
