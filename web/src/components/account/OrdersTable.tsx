import Link from "next/link";
import { money, shortDate } from "@/lib/format";
import type { OrderSummary } from "@/lib/types";
import { StatusPill } from "./OrderDetailView";

export function OrdersTable({ orders }: { orders: OrderSummary[] }) {
  if (orders.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-zinc-500">
        No orders yet. <Link href="/products" className="font-semibold text-brand-700 hover:underline">Start shopping</Link>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="bg-zinc-50 text-xs tracking-wide text-zinc-500 uppercase">
          <tr>
            <th className="px-4 py-3 font-semibold">Order</th>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Items</th>
            <th className="px-4 py-3 font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {orders.map((o) => (
            <tr key={o.orderNumber} className="hover:bg-zinc-50/60">
              <td className="px-4 py-3 font-semibold text-zinc-900">#{o.orderNumber}</td>
              <td className="px-4 py-3 text-zinc-600">{shortDate(o.placedAt)}</td>
              <td className="px-4 py-3 text-zinc-600">{o.itemCount}</td>
              <td className="px-4 py-3 font-medium">{money(o.grandTotal)}</td>
              <td className="px-4 py-3"><StatusPill status={o.status} /></td>
              <td className="px-4 py-3 text-right">
                <Link href={`/home/orders/${o.orderNumber}`} className="font-semibold text-brand-700 hover:underline">View</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
