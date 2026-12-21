"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { getAreasAction, placeOrderAction, quoteAction, saveCheckoutContactAction } from "@/lib/actions";
import { money, normalizeMobile, withPackLabel } from "@/lib/format";
import type { Address, AreaOption, CheckoutOptions, CheckoutQuote, CustomerProfile, DistrictOption } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { ProductImage } from "@/components/product/ProductImage";
import { CartIcon, ShieldIcon, TruckIcon, XIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

type Props = {
  options: CheckoutOptions;
  districts: DistrictOption[];
  profile: CustomerProfile | null;
  addresses: Address[];
};

export function CheckoutForm({ options, districts, profile, addresses }: Props) {
  const { cart, loading, setQuantity, remove, pending: cartPending } = useCart();
  const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];

  const [name, setName] = useState(preferred?.recipientName ?? profile?.fullName ?? "");
  const [phone, setPhone] = useState(preferred?.recipientPhone ?? profile?.mobile ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [districtId, setDistrictId] = useState<number | "">(preferred?.districtId ?? "");
  const [areaId, setAreaId] = useState<number | "">(preferred?.areaId ?? "");
  const [address, setAddress] = useState(preferred ? [preferred.addressLine1, preferred.addressLine2, preferred.landmark].filter(Boolean).join(", ") : "");
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState(options.paymentMethods[0]?.code ?? "cod");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [areas, setAreas] = useState<{ districtId: number | null; list: AreaOption[] }>({ districtId: null, list: [] });
  const [rawQuote, setRawQuote] = useState<CheckoutQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [placing, startPlacing] = useTransition();
  const cartKey = useMemo(() => cart?.items.map((i) => `${i.productId}:${i.quantity}`).join(",") ?? "", [cart]);
  const quoteSeq = useRef(0);

  useEffect(() => {
    if (!districtId) return;
    let cancelled = false;
    void getAreasAction(Number(districtId)).then((list) => !cancelled && setAreas({ districtId: Number(districtId), list }));
    return () => {
      cancelled = true;
    };
  }, [districtId]);

  useEffect(() => {
    if (!districtId || !cartKey) return;
    const seq = ++quoteSeq.current;
    const timer = setTimeout(async () => {
      const result = await quoteAction(Number(districtId), areaId ? Number(areaId) : undefined, coupon || undefined);
      if (seq !== quoteSeq.current) return;
      if (result.ok) setRawQuote(result.data);
      else setError(result.error);
    }, 250);
    return () => clearTimeout(timer);
  }, [districtId, areaId, coupon, cartKey]);

  // Only trust results that belong to the current district / cart.
  const visibleAreas = districtId && areas.districtId === districtId ? areas.list : [];
  const quote = districtId && cartKey ? rawQuote : null;
  const items = cart?.items ?? [];
  const subtotal = quote?.subtotal ?? cart?.subtotal ?? 0;
  const zones = new Map(options.shippingZones.map((z) => [z.code, z]));
  const zone = quote ? zones.get(quote.shippingZone.code) : undefined;

  function capture() {
    if (name || phone || address) void saveCheckoutContactAction({ name, phone, address });
  }

  function applyAddress(a: Address) {
    setName(a.recipientName);
    setPhone(a.recipientPhone);
    setDistrictId(a.districtId);
    setAreaId(a.areaId ?? "");
    setAddress([a.addressLine1, a.addressLine2, a.landmark].filter(Boolean).join(", "));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!normalizeMobile(phone)) return setError("Enter a valid Bangladeshi mobile number (01XXXXXXXXX).");
    if (!districtId) return setError("Please choose your district.");
    if (items.some((i) => !i.inStock)) return setError("Remove the out-of-stock items to continue.");
    startPlacing(async () => {
      const result = await placeOrderAction({
        customerName: name,
        phone,
        email: email || undefined,
        districtId: Number(districtId),
        areaId: areaId ? Number(areaId) : undefined,
        address,
        note: note || undefined,
        paymentMethodCode: payment,
        couponCode: quote?.couponCode ?? undefined,
      });
      if (result && !result.ok) setError(result.error);
    });
  }

  if (!loading && items.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <CartIcon size={48} className="mx-auto text-zinc-300" />
        <h2 className="mt-4 text-lg font-semibold text-zinc-900">Your cart is empty</h2>
        <p className="mt-1 text-sm text-zinc-500">Add a few products and come back to check out.</p>
        <Link href="/products" className="btn-primary mt-6">Continue shopping</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        {!profile && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4 text-sm text-brand-900">
            <span>Have an account? Sign in for faster checkout and to track your orders.</span>
            <span className="flex gap-2">
              <Link href="/login?next=/checkout" className="btn-primary py-2">Sign in</Link>
              <Link href="/register?next=/checkout" className="btn-outline py-2">Register</Link>
            </span>
          </div>
        )}

        <section className="card p-5">
          <h2 className="mb-4 border-l-4 border-accent-500 pl-3 text-lg font-bold text-zinc-900">Order review</h2>
          {loading ? (
            <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
          ) : (
            <ul className={`divide-y divide-zinc-100 ${cartPending ? "opacity-70" : ""}`}>
              {items.map((item) => (
                <li key={item.productId} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="h-16 w-16 shrink-0 rounded-lg border border-zinc-100 bg-zinc-50 p-1">
                    <ProductImage src={item.imageUrl} alt={item.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-zinc-800">{withPackLabel(item.name, item.packLabel)}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm">
                      <span className="text-zinc-500">Qty</span>
                      <QuantityStepper size="sm" value={item.quantity} max={item.maxOrderQty ?? 99} onChange={(q) => setQuantity(item.productId, q)} disabled={cartPending} />
                      {!item.inStock && <span className="text-xs font-medium text-rose-600">Out of stock</span>}
                    </div>
                  </div>
                  <span className="font-semibold text-zinc-900">{money(item.lineTotal)}</span>
                  <button type="button" onClick={() => remove(item.productId)} className="text-zinc-400 hover:text-rose-600" aria-label={`Remove ${item.name}`}>
                    <XIcon size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 border-l-4 border-accent-500 pl-3 text-lg font-bold text-zinc-900">Shipping address</h2>
          {addresses.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {addresses.map((a) => (
                <button key={a.addressId} type="button" onClick={() => applyAddress(a)} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-brand-600 hover:text-brand-700">
                  {a.label ?? a.recipientName} · {a.areaName ?? a.districtName}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="label">Full name *</label>
              <input id="name" required value={name} onChange={(e) => setName(e.target.value)} onBlur={capture} className="input" autoComplete="name" />
            </div>
            <div>
              <label htmlFor="phone" className="label">Mobile number *</label>
              <div className="flex">
                <span className="grid place-items-center rounded-l-lg border border-r-0 border-zinc-300 bg-zinc-100 px-3 text-sm font-medium text-zinc-600">+88</span>
                <input id="phone" required inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={capture} className="input rounded-l-none" autoComplete="tel-national" />
              </div>
            </div>
            <div>
              <label htmlFor="email" className="label">Email (optional)</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="email" />
            </div>
            <div>
              <label htmlFor="district" className="label">District *</label>
              <select id="district" required value={districtId} onChange={(e) => { setDistrictId(e.target.value ? Number(e.target.value) : ""); setAreaId(""); }} className="input">
                <option value="">Select district</option>
                {districts.map((d) => (
                  <option key={d.districtId} value={d.districtId}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="area" className="label">Area / Thana</label>
              <select id="area" value={areaId} onChange={(e) => setAreaId(e.target.value ? Number(e.target.value) : "")} className="input" disabled={!districtId || visibleAreas.length === 0}>
                <option value="">{districtId ? "Select area" : "Choose a district first"}</option>
                {visibleAreas.map((a) => (
                  <option key={a.areaId} value={a.areaId}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address" className="label">Full address *</label>
              <textarea id="address" required rows={2} placeholder="House, road, block, landmark" value={address} onChange={(e) => setAddress(e.target.value)} onBlur={capture} className="input" autoComplete="street-address" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="note" className="label">Order note (optional)</label>
              <input id="note" placeholder="e.g. call before delivery" value={note} onChange={(e) => setNote(e.target.value)} className="input" />
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-44">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold text-zinc-900">Payment method</h2>
          <div className="space-y-2">
            {options.paymentMethods.map((m) => (
              <label key={m.code} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm font-medium transition ${payment === m.code ? "border-brand-600 bg-brand-50/60 text-brand-900" : "border-zinc-200 text-zinc-700 hover:border-zinc-300"}`}>
                <input type="radio" name="payment" value={m.code} checked={payment === m.code} onChange={() => setPayment(m.code)} className="accent-brand-700" />
                {m.name}
                {m.methodType === "cod" && <span className="ml-auto text-xs text-zinc-500">Pay when delivered</span>}
              </label>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold text-zinc-900">Order summary</h2>
          <div className="mb-4 flex gap-2">
            <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Coupon code" className="input py-2 uppercase" aria-label="Coupon code" />
            <button type="button" className="btn-outline py-2" onClick={() => setCoupon(couponInput.trim())} disabled={!couponInput.trim() || !districtId}>
              Apply
            </button>
          </div>
          {quote?.couponMessage && <p className="-mt-2 mb-3 text-xs text-rose-600">{quote.couponMessage}</p>}
          {!districtId && <p className="-mt-2 mb-3 text-xs text-zinc-500">Choose your district to see the delivery charge.</p>}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-600">Subtotal</dt><dd className="font-medium">{money(subtotal)}</dd></div>
            {quote && quote.couponDiscount > 0 && (
              <div className="flex justify-between text-brand-700"><dt>Discount ({quote.couponCode})</dt><dd>−{money(quote.couponDiscount)}</dd></div>
            )}
            <div className="flex justify-between">
              <dt className="text-zinc-600">Delivery {quote ? `(${quote.shippingZone.name})` : ""}</dt>
              <dd className="font-medium">{quote ? (quote.shippingFee === 0 ? "Free" : money(quote.shippingFee)) : "—"}</dd>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-base">
              <dt className="font-bold text-zinc-900">Total</dt>
              <dd className="font-bold text-zinc-900">{money(quote?.grandTotal ?? subtotal)}</dd>
            </div>
          </dl>
          {zone && (
            <p className="mt-3 flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
              <TruckIcon size={16} className="text-brand-700" /> Estimated delivery {zone.minDeliveryDays}–{zone.maxDeliveryDays} days
            </p>
          )}
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          <button type="submit" disabled={placing || loading || items.length === 0} className="btn-accent mt-4 h-12 w-full text-base">
            {placing ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-3 flex items-start gap-2 text-xs text-zinc-500">
            <ShieldIcon size={16} className="shrink-0 text-brand-700" /> Your details are only used to deliver this order. Our team may call to confirm it.
          </p>
        </section>
      </aside>
    </form>
  );
}
