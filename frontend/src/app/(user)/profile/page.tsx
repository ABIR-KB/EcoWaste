import type { Metadata } from "next";

import { ProfileForm } from "@/features/auth/components/profile-form";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-semibold text-eco-700">Your account</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-950">
          Profile
        </h1>
        <p className="mt-2 text-stone-600">
          Keep your name and password up to date.
        </p>
      </div>
      <ProfileForm />
    </div>
  );
}
