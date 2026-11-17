import type { Metadata } from "next";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { store } from "@/lib/store";
import { PasswordForm, ProfileForm } from "@/components/account/ProfileForms";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const profile = await withCustomer("/home/profile", (token) => store.profile(token));
  return (
    <div className="space-y-6">
      <ProfileForm profile={profile} />
      <PasswordForm />
    </div>
  );
}
