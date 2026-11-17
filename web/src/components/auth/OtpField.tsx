"use client";

import { useEffect, useState } from "react";
import { requestOtpAction } from "@/lib/actions";

/** Mobile number + "Send OTP" + code input. Reports the code and mobile to the parent. */
export function OtpField({
  purpose,
  mobile,
  onMobile,
  code,
  onCode,
  onError,
}: {
  purpose: "login" | "register" | "reset_password";
  mobile: string;
  onMobile: (value: string) => void;
  code: string;
  onCode: (value: string) => void;
  onError: (message: string | null) => void;
}) {
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function send() {
    onError(null);
    setSending(true);
    const result = await requestOtpAction(mobile, purpose);
    setSending(false);
    if (!result.ok) return onError(result.error);
    setSent(true);
    setWait(60);
  }

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={`otp-mobile-${purpose}`} className="label">Mobile number</label>
        <div className="flex gap-2">
          <div className="flex flex-1">
            <span className="grid place-items-center rounded-l-lg border border-r-0 border-zinc-300 bg-zinc-100 px-3 text-sm text-zinc-600">+88</span>
            <input id={`otp-mobile-${purpose}`} value={mobile} onChange={(e) => onMobile(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className="input rounded-l-none" autoComplete="tel-national" />
          </div>
          <button type="button" onClick={send} disabled={sending || wait > 0 || mobile.length < 11} className="btn-outline shrink-0 px-3">
            {sending ? "Sending…" : wait > 0 ? `Resend ${wait}s` : sent ? "Resend" : "Send OTP"}
          </button>
        </div>
      </div>
      {sent && (
        <div>
          <label htmlFor={`otp-code-${purpose}`} className="label">Verification code</label>
          <input id={`otp-code-${purpose}`} value={code} onChange={(e) => onCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6-digit code" className="input tracking-[0.4em]" autoComplete="one-time-code" />
          <p className="mt-1 text-xs text-zinc-500">We sent a code by SMS to {mobile}.</p>
        </div>
      )}
    </div>
  );
}
