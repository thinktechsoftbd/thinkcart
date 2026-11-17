import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Sign in" subtitle="Access your ThinkCart account securely">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-zinc-100" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
