import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LotDetailView } from "@/features/lots/components/lot-detail";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Lot details",
};

export default async function LotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <LotDetailView lotId={id} viewerId={session.userId} />
    </div>
  );
}
