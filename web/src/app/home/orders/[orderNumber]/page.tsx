import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { ApiError } from "@/lib/erp";
import { store } from "@/lib/store";
import { OrderDetailView } from "@/components/account/OrderDetailView";
import { ChevronLeftIcon } from "@/components/ui/Icons";

export default function OrderPage({ params }: PageProps<"/home/orders/[orderNumber]">) {
  return (
    <div className="space-y-4">
      <Link href="/home/orders" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
        <ChevronLeftIcon size={16} /> Back to orders
      </Link>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-zinc-100" />}>
        <Order params={params} />
      </Suspense>
    </div>
  );
}

async function Order({ params }: { params: PageProps<"/home/orders/[orderNumber]">["params"] }) {
  const { orderNumber } = await params;
  const order = await withCustomer(`/home/orders/${orderNumber}`, async (token) => {
    try {
      return await store.order(token, orderNumber);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  });
  if (!order) notFound();
  return <OrderDetailView order={order} />;
}
