import { redirect } from "next/navigation";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/session";

const benefits = [
  "Turn leftover materials into someone else's resource",
  "Whole-lot handovers with no bidding or payments",
  "A clear timeline for every listing and collection",
];

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (session) {
    redirect(
      session.role === "OFFICER" ? "/officer/dashboard" : "/marketplace",
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-20">
      <aside className="hidden lg:block">
        <Badge variant="success">Local recycling, made simple</Badge>
        <h2 className="mt-5 text-4xl font-semibold tracking-tight text-stone-950">
          Waste is only waste when it is in the wrong place.
        </h2>
        <p className="mt-4 max-w-md text-stone-600">
          EcoWaste keeps useful materials moving between neighbours, workshops
          and small businesses in the same city.
        </p>
        <ul className="mt-8 space-y-3">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex gap-3 text-sm text-stone-700">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-eco-100 text-eco-700">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="size-3.5"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 5.296a1 1 0 0 1 0 1.414l-7.25 7.25a1 1 0 0 1-1.414 0l-3.25-3.25a1 1 0 1 1 1.414-1.414l2.543 2.543 6.543-6.543a1 1 0 0 1 1.414 0Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              {benefit}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-stone-500">
          Looking for the public page?{" "}
          <Link href="/" className="font-medium text-eco-700 hover:underline">
            Back to EcoWaste
          </Link>
        </p>
      </aside>

      <div className="mx-auto w-full max-w-md">{children}</div>
    </div>
  );
}
