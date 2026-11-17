import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getLastOrder } from "@/lib/session";
import { store } from "@/lib/store";
import { OrderDetailView } from "@/components/account/OrderDetailView";
import { CartRefresh } from "@/components/cart/CartRefresh";
import { CheckIcon } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Order placed" };

export default function OrderSuccessPage() {
  return (
    <div className="container-tc max-w-5xl py-8">
      <CartRefresh />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />}>
        <Confirmation />
      </Suspense>
    </div>
  );
}

async function Confirmation() {
  const last = await getLastOrder();
  const order = last ? await store.trackOrder(last.orderNumber, last.phone).catch(() => null) : null;

  return (
    <div className="space-y-6">
      <div className="card flex flex-col items-center p-8 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-brand-700">
          <CheckIcon size={34} />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900">Thank you! Your order is placed.</h1>
        {last ? (
          <p className="mt-2 text-zinc-600">
            Order number <span className="font-semibold text-zinc-900">#{last.orderNumber}</span>. We&apos;ll call or SMS you to confirm it shortly.
          </p>
        ) : (
          <p className="mt-2 text-zinc-600">You can follow your order from your account or the order tracking page.</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/products" className="btn-primary">Continue shopping</Link>
          <Link href="/track-order" className="btn-outline">Track order</Link>
        </div>
      </div>
      {order && <OrderDetailView order={order} />}
    </div>
  );
}
