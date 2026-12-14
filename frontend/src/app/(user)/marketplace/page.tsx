import type { Metadata } from "next";

import { MarketplaceBrowser } from "@/features/lots/components/marketplace-browser";

export const metadata: Metadata = {
  title: "Marketplace",
};

export default function MarketplacePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-semibold text-eco-700">Browse materials</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-950">
          Marketplace
        </h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          Find recyclable materials listed by people nearby. Reserve a whole lot
          and arrange a handover.
        </p>
      </div>
      <MarketplaceBrowser />
    </div>
  );
}
