"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteAddressAction, getAreasAction, saveAddressAction } from "@/lib/actions";
import type { Address, AreaOption, DistrictOption } from "@/lib/types";
import { MapPinIcon, PlusIcon } from "@/components/ui/Icons";

type Draft = {
  addressId?: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  districtId: number | "";
  areaId: number | "";
  addressLine1: string;
  landmark: string;
  isDefault: boolean;
};

const blank: Draft = { label: "Home", recipientName: "", recipientPhone: "", districtId: "", areaId: "", addressLine1: "", landmark: "", isDefault: false };

export function AddressBook({ addresses, districts }: { addresses: Address[]; districts: DistrictOption[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!draft?.districtId) return;
    let cancelled = false;
    void getAreasAction(Number(draft.districtId)).then((list) => !cancelled && setAreas(list));
    return () => {
      cancelled = true;
    };
  }, [draft?.districtId]);

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    start(async () => {
      setError(null);
      const result = await saveAddressAction(
        {
          label: draft.label || undefined,
          recipientName: draft.recipientName,
          recipientPhone: draft.recipientPhone,
          districtId: Number(draft.districtId),
          areaId: draft.areaId ? Number(draft.areaId) : undefined,
          addressLine1: draft.addressLine1,
          landmark: draft.landmark || undefined,
          isDefault: draft.isDefault,
        },
        draft.addressId,
      );
      if (!result.ok) return setError(result.error);
      setDraft(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="card flex items-center justify-between p-5">
        <h1 className="text-lg font-bold text-zinc-900">Saved addresses</h1>
        {!draft && (
          <button type="button" className="btn-primary py-2" onClick={() => { setDraft(blank); setAreas([]); }}>
            <PlusIcon size={16} /> Add address
          </button>
        )}
      </div>

      {draft && (
        <form onSubmit={save} className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="font-semibold text-zinc-900 sm:col-span-2">{draft.addressId ? "Edit address" : "New address"}</h2>
          <div>
            <label className="label" htmlFor="a-label">Label</label>
            <input id="a-label" value={draft.label} onChange={(e) => set({ label: e.target.value })} className="input" placeholder="Home, Office…" />
          </div>
          <div>
            <label className="label" htmlFor="a-name">Recipient name *</label>
            <input id="a-name" required value={draft.recipientName} onChange={(e) => set({ recipientName: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="a-phone">Mobile number *</label>
            <input id="a-phone" required inputMode="tel" value={draft.recipientPhone} onChange={(e) => set({ recipientPhone: e.target.value })} className="input" placeholder="01XXXXXXXXX" />
          </div>
          <div>
            <label className="label" htmlFor="a-district">District *</label>
            <select id="a-district" required value={draft.districtId} onChange={(e) => set({ districtId: e.target.value ? Number(e.target.value) : "", areaId: "" })} className="input">
              <option value="">Select district</option>
              {districts.map((d) => <option key={d.districtId} value={d.districtId}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="a-area">Area / Thana</label>
            <select id="a-area" value={draft.areaId} onChange={(e) => set({ areaId: e.target.value ? Number(e.target.value) : "" })} className="input" disabled={!draft.districtId}>
              <option value="">Select area</option>
              {areas.map((a) => <option key={a.areaId} value={a.areaId}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="a-landmark">Landmark</label>
            <input id="a-landmark" value={draft.landmark} onChange={(e) => set({ landmark: e.target.value })} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="a-line">Address *</label>
            <textarea id="a-line" required rows={2} value={draft.addressLine1} onChange={(e) => set({ addressLine1: e.target.value })} className="input" placeholder="House, road, block" />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700 sm:col-span-2">
            <input type="checkbox" checked={draft.isDefault} onChange={(e) => set({ isDefault: e.target.checked })} className="accent-brand-700" /> Use as my default address
          </label>
          {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save address"}</button>
            <button type="button" className="btn-outline" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}

      {addresses.length === 0 && !draft ? (
        <div className="card p-10 text-center text-sm text-zinc-500">
          <MapPinIcon size={36} className="mx-auto text-zinc-300" />
          <p className="mt-3">No saved addresses yet. Add one for faster checkout.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.addressId} className={`card p-5 ${a.isDefault ? "border-brand-500 ring-1 ring-brand-500" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-900">{a.label ?? "Address"}</span>
                {a.isDefault && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Default</span>}
              </div>
              <p className="mt-2 text-sm text-zinc-800">{a.recipientName} · {a.recipientPhone}</p>
              <p className="text-sm text-zinc-600">{[a.addressLine1, a.landmark].filter(Boolean).join(", ")}</p>
              <p className="text-sm text-zinc-600">{[a.areaName, a.districtName].filter(Boolean).join(", ")}</p>
              <div className="mt-4 flex gap-4 text-sm font-semibold">
                <button
                  type="button"
                  className="text-brand-700 hover:underline"
                  onClick={() => {
                    setAreas([]);
                    setDraft({
                      addressId: a.addressId,
                      label: a.label ?? "",
                      recipientName: a.recipientName,
                      recipientPhone: a.recipientPhone,
                      districtId: a.districtId,
                      areaId: a.areaId ?? "",
                      addressLine1: a.addressLine1,
                      landmark: a.landmark ?? "",
                      isDefault: a.isDefault,
                    });
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="text-rose-600 hover:underline"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const result = await deleteAddressAction(a.addressId);
                      if (result.ok) router.refresh();
                      else setError(result.error);
                    })
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
