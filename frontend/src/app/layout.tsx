import type { Metadata } from "next";
import Link from "next/link";

import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "EcoWaste — Local recycling marketplace",
    template: "%s · EcoWaste",
  },
  description:
    "List recyclable materials, find useful resources nearby, and keep waste in circulation.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900 antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-stone-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>EcoWaste · Municipal waste and recycling marketplace</p>
            <div className="flex items-center gap-4">
              <Link href="/api/health" className="hover:text-eco-700">
                API status
              </Link>
              <span aria-hidden="true">·</span>
              <span>University course project</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
