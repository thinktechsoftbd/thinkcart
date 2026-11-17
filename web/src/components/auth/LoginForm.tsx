"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { loginAction, otpLoginAction, resetPasswordAction } from "@/lib/actions";
import { LockIcon } from "@/components/ui/Icons";
import { Divider } from "./AuthShell";
import { OtpField } from "./OtpField";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? undefined;
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string } | undefined | void>) =>
    start(async () => {
      setError(null);
      const result = await fn();
      if (result && !result.ok) setError(result.error ?? "Something went wrong.");
    });

  if (mode === "reset") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-zinc-600">Get a code on your mobile, then choose a new password.</p>
        <OtpField purpose="reset_password" mobile={mobile} onMobile={setMobile} code={code} onCode={setCode} onError={setError} />
        <div>
          <label htmlFor="new-password" className="label">New password</label>
          <input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" autoComplete="new-password" minLength={6} />
        </div>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <button
          type="button"
          disabled={pending || code.length < 4 || newPassword.length < 6}
          className="btn-primary w-full"
          onClick={() =>
            run(async () => {
              const result = await resetPasswordAction(mobile, code, newPassword);
              if (result.ok) {
                setMode("signin");
                setLogin(mobile);
                setPassword("");
                setNotice("Password changed. Sign in with your new password.");
              }
              return result;
            })
          }
        >
          Reset password
        </button>
        <button type="button" className="w-full text-sm font-medium text-brand-700 hover:underline" onClick={() => setMode("signin")}>
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div>
      <section aria-labelledby="otp-login">
        <h2 id="otp-login" className="mb-3 text-sm font-semibold text-zinc-800">Sign in with mobile number</h2>
        <OtpField purpose="login" mobile={mobile} onMobile={setMobile} code={code} onCode={setCode} onError={setError} />
        {code.length >= 4 && (
          <button type="button" disabled={pending} className="btn-primary mt-3 w-full" onClick={() => run(() => otpLoginAction(mobile, code, next))}>
            Verify &amp; sign in
          </button>
        )}
      </section>

      <Divider label="or" />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => loginAction(login, password, next));
        }}
        className="space-y-4"
      >
        <h2 className="text-sm font-semibold text-zinc-800">Sign in with password</h2>
        <div>
          <label htmlFor="login" className="label">Mobile number or email</label>
          <input id="login" required value={login} onChange={(e) => setLogin(e.target.value)} className="input" autoComplete="username" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoComplete="current-password" />
        </div>
        <div className="flex justify-end text-sm">
          <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setMode("reset")}>
            Forgot password?
          </button>
        </div>
        {notice && <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{notice}</p>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={pending} className="btn-primary h-11 w-full">
          <LockIcon size={16} /> {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        Don&apos;t have an account?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-brand-700 hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
