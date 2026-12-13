import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "My orders",
};

export default function MyOrdersPage() {
  return (
    <PagePlaceholder
      title="My orders"
      eyebrow="User area"
      description="Track reservations, completed handovers and cancelled orders."
      nextTask="T5"
    />
  );
}
