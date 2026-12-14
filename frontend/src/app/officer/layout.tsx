import { redirect } from "next/navigation";

import { OfficerSidebar } from "@/components/layout/officer-sidebar";
import { getSession } from "@/lib/session";

export default async function OfficerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "OFFICER") {
    redirect("/marketplace");
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <OfficerSidebar />
      <main className="min-w-0 flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
