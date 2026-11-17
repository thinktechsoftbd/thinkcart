"use client";

import { useState, useTransition } from "react";
import { changePasswordAction, updateProfileAction } from "@/lib/actions";
import type { CustomerProfile } from "@/lib/types";

function Status({ value }: { value: { ok: boolean; text: string } | null }) {
  if (!value) return null;
  return <p role="status" className={`text-sm ${value.ok ? "text-brand-700" : "text-rose-600"}`}>{value.text}</p>;
}

export function ProfileForm({ profile }: { profile: CustomerProfile }) {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      action={(formData) =>
        start(async () => {
          const result = await updateProfileAction({
            fullName: String(formData.get("fullName") ?? ""),
            email: String(formData.get("email") ?? ""),
            gender: (String(formData.get("gender") ?? "") || null) as CustomerProfile["gender"],
            dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
          });
          setStatus(result.ok ? { ok: true, text: "Profile saved." } : { ok: false, text: result.error });
        })
      }
      className="card grid gap-4 p-5 sm:grid-cols-2"
    >
      <h1 className="text-lg font-bold text-zinc-900 sm:col-span-2">Profile</h1>
      <div>
        <label className="label" htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" required defaultValue={profile.fullName} className="input" autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="mobile">Mobile number</label>
        <input id="mobile" value={profile.mobile} disabled className="input bg-zinc-50 text-zinc-500" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" defaultValue={profile.email ?? ""} className="input" autoComplete="email" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="gender">Gender</label>
          <select id="gender" name="gender" defaultValue={profile.gender ?? ""} className="input">
            <option value="">—</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="dateOfBirth">Date of birth</label>
          <input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={profile.dateOfBirth?.slice(0, 10) ?? ""} className="input" />
        </div>
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save changes"}</button>
        <Status value={status} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      action={(formData) =>
        start(async () => {
          const current = String(formData.get("current") ?? "");
          const next = String(formData.get("next") ?? "");
          if (next !== String(formData.get("confirm") ?? "")) return setStatus({ ok: false, text: "The new passwords don't match." });
          const result = await changePasswordAction(current, next);
          setStatus(result.ok ? { ok: true, text: "Password changed." } : { ok: false, text: result.error });
        })
      }
      className="card grid gap-4 p-5 sm:grid-cols-3"
    >
      <h2 className="text-lg font-bold text-zinc-900 sm:col-span-3">Change password</h2>
      <div>
        <label className="label" htmlFor="current">Current password</label>
        <input id="current" name="current" type="password" required className="input" autoComplete="current-password" />
      </div>
      <div>
        <label className="label" htmlFor="next">New password</label>
        <input id="next" name="next" type="password" required minLength={6} className="input" autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" required minLength={6} className="input" autoComplete="new-password" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button type="submit" disabled={pending} className="btn-primary">{pending ? "Updating…" : "Update password"}</button>
        <Status value={status} />
      </div>
    </form>
  );
}
