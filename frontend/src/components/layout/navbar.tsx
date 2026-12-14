import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/session";

const publicLinks = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/#how-it-works", label: "How it works" },
];

const userLinks = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/lots/new", label: "Sell a lot" },
  { href: "/my-lots", label: "My lots" },
  { href: "/my-orders", label: "My orders" },
];

const officerLinks = [
  { href: "/officer/dashboard", label: "Dashboard" },
  { href: "/officer/users", label: "Users" },
  { href: "/officer/lots", label: "Lots" },
];

export async function Navbar() {
  const session = await getSession();
  const isOfficer = session?.role === "OFFICER";
  const links = session ? (isOfficer ? officerLinks : userLinks) : publicLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-stone-900"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-eco-600 text-white shadow-sm">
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
              <path d="M7.5 19.5h9a3 3 0 0 0 2.6-4.5l-1.6-2.8" />
              <path d="m14.6 9.7-1.9-3.2a3 3 0 0 0-5.2 0L5.3 10" />
              <path d="m3.2 13.8 1.5 2.6a3 3 0 0 0 3.9 1.2" />
              <path d="m9.5 15.7-2.6 1.5 1.5 2.6" />
              <path d="M14.9 13.8h3.1l-1.5 2.6" />
              <path d="M7.8 6.4 6.3 9 3.2 8.9" />
            </svg>
          </span>
          <span className="text-lg">EcoWaste</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="order-3 w-full md:order-none md:w-auto"
        >
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-stone-600">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="transition-colors hover:text-eco-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {session ? (
            <>
              <Badge
                variant={isOfficer ? "info" : "neutral"}
                className="hidden sm:inline-flex"
              >
                {isOfficer ? "Officer" : "User"}
              </Badge>
              <Link
                href="/profile"
                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"
              >
                Profile
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-eco-600 px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-eco-700"
              >
                Join EcoWaste
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
