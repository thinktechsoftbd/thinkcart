import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCustomerToken } from "@/lib/session";
import { store } from "@/lib/store";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { ChevronRightIcon } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <div className="container-tc py-6">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold text-zinc-900">Checkout</h1>
        <nav aria-label="Breadcrumb" className="mt-1 flex items-center justify-center gap-1 text-sm text-zinc-500">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <ChevronRightIcon size={14} />
          <span className="text-accent-600">Checkout</span>
        </nav>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}>
        <CheckoutLoader />
      </Suspense>
    </div>
  );
}

async function CheckoutLoader() {
  const token = await getCustomerToken();
  const [options, districts, profile, addresses] = await Promise.all([
    store.checkoutOptions(),
    store.districts(),
    token ? store.profile(token).catch(() => null) : null,
    token ? store.addresses(token).catch(() => []) : [],
  ]);
  return <CheckoutForm options={options} districts={districts} profile={profile} addresses={addresses} />;
}
