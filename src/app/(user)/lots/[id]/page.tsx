import type { Metadata } from "next";

import { LotDetailView } from "@/features/lots/components/lot-detail";

export const metadata: Metadata = {
  title: "Lot details",
};

export default async function LotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <LotDetailView lotId={id} />
    </div>
  );
}
