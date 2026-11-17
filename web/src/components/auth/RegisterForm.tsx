"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { registerAction } from "@/lib/actions";
import { Divider } from "./AuthShell";
import { OtpField } from "./OtpField";

export function RegisterForm() {
  const next = useSearchParams().get("next") ?? undefined;
  const [verifyWithOtp, setVerifyWithOtp] = useState(false);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) return setError("The passwords don't match.");
    start(async () => {
      const result = await registerAction({ fullName, mobile, email, password, otpCode: verifyWithOtp ? code : undefined, next });
      if (result && !result.ok) {
        setError(result.error);
        if (result.code === "otp_required") setVerifyWithOtp(true);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {verifyWithOtp ? (
        <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
          <p className="mb-3 text-sm text-brand-900">Verify your mobile number with a one-time code.</p>
          <OtpField purpose="register" mobile={mobile} onMobile={setMobile} code={code} onCode={setCode} onError={setError} />
        </div>
      ) : (
        <>
          <button type="button" onClick={() => setVerifyWithOtp(true)} className="btn-outline w-full">
            Sign up with mobile OTP
          </button>
          <Divider label="or register with password" />
          <div>
            <label htmlFor="mobile" className="label">Mobile number *</label>
            <div className="flex">
              <span className="grid place-items-center rounded-l-lg border border-r-0 border-zinc-300 bg-zinc-100 px-3 text-sm text-zinc-600">+88</span>
              <input id="mobile" required value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className="input rounded-l-none" autoComplete="tel-national" />
            </div>
          </div>
        </>
      )}

      <div>
        <label htmlFor="fullName" className="label">Full name *</label>
        <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="email" className="label">Email (optional)</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="email" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="label">Password *</label>
          <input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password *</label>
          <input id="confirm" type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" autoComplete="new-password" />
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={pending || (verifyWithOtp && code.length < 4)} className="btn-primary h-11 w-full">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
