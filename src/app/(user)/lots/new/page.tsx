import type { Metadata } from "next";

import { CreateLotForm } from "@/features/lots/components/create-lot-form";

export const metadata: Metadata = {
  title: "Sell a lot",
};

export default function NewLotPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-semibold text-eco-700">New listing</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-950">
          Sell a lot
        </h1>
        <p className="mt-2 text-stone-600">
          Add an optional photo, confirm the material and describe what you have
          available.
        </p>
      </div>
      <CreateLotForm />
    </div>
  );
}
