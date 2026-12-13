import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";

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

  return <>{children}</>;
}
