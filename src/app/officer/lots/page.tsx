import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "Officer · Lots",
};

export default function OfficerLotsPage() {
  return (
    <PagePlaceholder
      title="Lots"
      eyebrow="Officer area"
      description="Inspect and moderate marketplace listings."
      nextTask="T7"
    />
  );
}
