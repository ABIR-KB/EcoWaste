import type { Metadata } from "next";
import Link from "next/link";

import { MyLotsTable } from "@/features/lots/components/my-lots-table";

export const metadata: Metadata = {
  title: "My lots",
};

export default async function MyLotsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-eco-700">Your listings</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-950">
            My lots
          </h1>
          <p className="mt-2 text-stone-600">
            Edit or remove listings while they are still available.
          </p>
        </div>
        <Link
          href="/lots/new"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-eco-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-eco-700"
        >
          Sell a lot
        </Link>
      </div>
      <MyLotsTable justCreated={created === "1"} />
    </div>
  );
}
