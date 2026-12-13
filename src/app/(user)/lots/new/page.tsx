import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "Sell a lot",
};

export default function NewLotPage() {
  return (
    <PagePlaceholder
      title="List a lot"
      eyebrow="User area"
      description="Create a listing with a material, quantity, location and optional photo."
      nextTask="T3"
    />
  );
}
