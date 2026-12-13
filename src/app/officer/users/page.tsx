import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = {
  title: "Officer · Users",
};

export default function OfficerUsersPage() {
  return (
    <PagePlaceholder
      title="Users"
      eyebrow="Officer area"
      description="Review accounts and manage access when needed."
      nextTask="T7"
    />
  );
}
