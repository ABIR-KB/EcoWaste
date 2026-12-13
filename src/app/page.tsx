import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MATERIAL_LABELS } from "@/lib/constants";

const features = [
  {
    title: "List in a minute",
    description:
      "Describe the material, quantity and pickup location. Add a photo if it helps.",
    icon: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
  },
  {
    title: "Claim a whole lot",
    description:
      "No bidding, no split orders. Reserve a lot and arrange a handover directly.",
    icon: (
      <>
        <path d="m5 13 4 4L19 7" />
      </>
    ),
  },
  {
    title: "Track every handover",
    description:
      "Each lot keeps a simple timeline from listing through collection.",
    icon: (
      <>
        <path d="M12 8v4l3 2" />
        <circle cx="12" cy="12" r="8" />
      </>
    ),
  },
];

const materialPreview = [
  { material: "PLASTIC", quantity: "12 kg", location: "North campus" },
  { material: "CARDBOARD", quantity: "8 kg", location: "Market district" },
  { material: "METAL", quantity: "24 kg", location: "Riverside" },
] as const;

export default function HomePage() {
  return (
    <div className="overflow-hidden">
      <section className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,var(--color-eco-100),transparent_55%),radial-gradient(circle_at_bottom_right,var(--color-amber-100),transparent_45%)]"
        />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pt-24">
          <div>
            <Badge variant="success">
              <span className="size-1.5 rounded-full bg-eco-600" />
              Local recycling marketplace
            </Badge>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl lg:text-6xl">
              Give good materials a{" "}
              <span className="text-eco-700">second life.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-stone-600">
              EcoWaste connects neighbours, workshops and small businesses so
              recyclable materials move to someone who can use them — instead
              of heading straight to landfill.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-eco-600 px-5 text-base font-medium text-white shadow-sm transition-colors hover:bg-eco-700"
              >
                Browse the marketplace
              </Link>
              <Link
                href="/lots/new"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-base font-medium text-stone-800 shadow-sm transition-colors hover:border-eco-300 hover:bg-eco-50"
              >
                List a lot
              </Link>
            </div>
            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 text-sm text-stone-600">
              <div>
                <dt className="font-medium text-stone-900">Whole lots only</dt>
                <dd>Simple, one-to-one handovers</dd>
              </div>
              <div>
                <dt className="font-medium text-stone-900">Free to use</dt>
                <dd>No payments or fees</dd>
              </div>
            </dl>
          </div>

          <Card className="relative rotate-1 bg-white/95">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  Recently listed
                </p>
                <p className="text-xs text-stone-500">Around your neighbourhood</p>
              </div>
              <Badge variant="neutral">Preview</Badge>
            </div>
            <CardContent className="space-y-3">
              {materialPreview.map((item) => (
                <div
                  key={item.material}
                  className="flex items-center justify-between gap-4 rounded-xl border border-stone-100 bg-stone-50/80 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-stone-900">
                      {MATERIAL_LABELS[item.material]}
                    </p>
                    <p className="text-xs text-stone-500">
                      {item.location} · {item.quantity}
                    </p>
                  </div>
                  <span className="rounded-full bg-eco-100 px-2.5 py-1 text-xs font-medium text-eco-800">
                    Available
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl border border-dashed border-eco-200 bg-eco-50/60 px-4 py-3 text-sm text-eco-800">
                <span>Your lot could be next.</span>
                <Link href="/lots/new" className="font-semibold hover:underline">
                  Get started →
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-stone-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-eco-700 uppercase">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-stone-950">
              A shorter path from waste to resource
            </h2>
            <p className="mt-3 text-stone-600">
              The whole flow stays deliberately small: list it, reserve it, hand
              it over.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => (
              <Card key={feature.title} className="h-full">
                <CardContent>
                  <div className="flex size-11 items-center justify-center rounded-xl bg-eco-100 text-eco-700">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-5"
                    >
                      {feature.icon}
                    </svg>
                  </div>
                  <p className="mt-4 text-xs font-semibold tracking-wide text-stone-400 uppercase">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-stone-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-eco-950 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Something useful is sitting in your storage room.
            </h2>
            <p className="mt-3 text-eco-100">
              Create an account, post your first lot, and let a neighbour put
              those materials to work.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Link
              href="/register"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-eco-900 shadow-sm transition-colors hover:bg-eco-50"
            >
              Create an account
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-white/25 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Explore lots
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
