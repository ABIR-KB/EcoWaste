import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "My lots",
};

export default function MyLotsPage() {
  return (
    <PagePlaceholder
      title="My lots"
      eyebrow="User area"
      description="Manage the materials you have listed and follow their status."
      nextTask="T3"
    />
  );
}
