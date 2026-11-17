import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { store } from "@/lib/store";
import { OrdersTable } from "@/components/account/OrdersTable";

export const metadata: Metadata = { title: "My orders" };

const FILTERS = [
  ["", "All"],
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
] as const;
const PAGE = 10;

export default function OrdersPage({ searchParams }: PageProps<"/home/orders">) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-zinc-100 px-5 py-4">
        <h1 className="text-lg font-bold text-zinc-900">My orders</h1>
      </div>
      <Suspense fallback={<div className="m-5 h-48 animate-pulse rounded-xl bg-zinc-100" />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/home/orders">["searchParams"] }) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";
  const page = Math.max(1, Number(params.page) || 1);
  const result = await withCustomer("/home/orders", (token) => store.orders(token, status || undefined, PAGE, (page - 1) * PAGE));
  const pages = Math.ceil(result.totalCount / PAGE);

  return (
    <>
      <div className="scrollbar-none flex gap-2 overflow-x-auto border-b border-zinc-100 px-5 py-3">
        {FILTERS.map(([value, label]) => (
          <Link
            key={value}
            href={value ? `/home/orders?status=${value}` : "/home/orders"}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap ${status === value ? "bg-brand-700 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <OrdersTable orders={result.items} />
      {pages > 1 && (
        <nav className="flex justify-center gap-2 border-t border-zinc-100 p-4" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={`/home/orders?${new URLSearchParams({ ...(status ? { status } : {}), page: String(n) })}`} className={`grid h-9 w-9 place-items-center rounded-lg text-sm font-semibold ${n === page ? "bg-brand-700 text-white" : "border border-zinc-300 text-zinc-700"}`}>
              {n}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
