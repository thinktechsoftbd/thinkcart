import Link from "next/link";
import { dateTime, money, statusLabel, statusTone, withPackLabel } from "@/lib/format";
import type { OrderDetail } from "@/lib/types";
import { ProductImage } from "@/components/product/ProductImage";

const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered"];

export function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusTone(status)}`}>{statusLabel(status)}</span>;
}

/** Order details shared by the account page, order tracking and the confirmation page. */
export function OrderDetailView({ order }: { order: OrderDetail }) {
  const step = FLOW.indexOf(order.status);
  const stopped = order.status === "cancelled" || order.status === "returned";
  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-zinc-500">Order</p>
            <p className="text-xl font-bold text-zinc-900">#{order.orderNumber}</p>
            <p className="text-sm text-zinc-500">Placed {dateTime(order.placedAt)}</p>
          </div>
          <div className="flex gap-2">
            <StatusPill status={order.status} />
            <StatusPill status={order.paymentStatus} />
          </div>
        </div>
        {!stopped && (
          <ol className="mt-6 grid grid-cols-5 gap-1">
            {FLOW.map((s, i) => (
              <li key={s} className="flex flex-col items-center gap-2 text-center">
                <span className={`h-1.5 w-full rounded-full ${i <= step ? "bg-brand-600" : "bg-zinc-200"}`} />
                <span className={`text-[11px] font-medium sm:text-xs ${i <= step ? "text-brand-800" : "text-zinc-400"}`}>{statusLabel(s)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-zinc-900">Items</h3>
          <ul className="divide-y divide-zinc-100">
            {order.items.map((item, i) => (
              <li key={`${item.sku}-${i}`} className="flex items-center gap-3 py-3">
                <div className="h-14 w-14 shrink-0 rounded-lg border border-zinc-100 bg-zinc-50 p-1">
                  <ProductImage src={item.imageUrl} alt={item.productName} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  {item.slug ? (
                    <Link href={`/products/${item.slug}`} className="font-medium text-zinc-800 hover:text-brand-700">{withPackLabel(item.productName, item.packLabel)}</Link>
                  ) : (
                    <span className="font-medium text-zinc-800">{withPackLabel(item.productName, item.packLabel)}</span>
                  )}
                  <p className="text-zinc-500">{item.quantity} × {money(item.unitPrice)}</p>
                </div>
                <span className="font-semibold">{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-zinc-200 pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-600">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
            {order.couponDiscount + order.manualDiscount > 0 && (
              <div className="flex justify-between text-brand-700"><dt>Discount</dt><dd>−{money(order.couponDiscount + order.manualDiscount)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-zinc-600">Delivery</dt><dd>{order.shippingFee === 0 ? "Free" : money(order.shippingFee)}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(order.grandTotal)}</dd></div>
            {order.paidAmount > 0 && <div className="flex justify-between text-zinc-600"><dt>Paid</dt><dd>{money(order.paidAmount)}</dd></div>}
          </dl>
        </div>

        <div className="space-y-5">
          <div className="card p-5 text-sm">
            <h3 className="mb-2 font-semibold text-zinc-900">Delivery to</h3>
            <p className="font-medium text-zinc-800">{order.shipping.name}</p>
            <p className="text-zinc-600">{order.shipping.phone}</p>
            <p className="mt-1 text-zinc-600">{order.shipping.address}</p>
            <p className="text-zinc-600">{[order.shipping.areaName, order.shipping.districtName].filter(Boolean).join(", ")}</p>
            <p className="mt-3 text-zinc-500">Payment: <span className="font-medium text-zinc-800 uppercase">{order.paymentMethodCode}</span></p>
          </div>
          {order.shipments.length > 0 && (
            <div className="card p-5 text-sm">
              <h3 className="mb-2 font-semibold text-zinc-900">Shipment</h3>
              {order.shipments.map((s, i) => (
                <p key={i} className="text-zinc-700">
                  {s.courierName} · {statusLabel(s.status)}
                  {s.trackingCode && (s.trackingUrl ? <a href={s.trackingUrl} className="ml-1 text-brand-700 underline" target="_blank" rel="noopener noreferrer">{s.trackingCode}</a> : ` · ${s.trackingCode}`)}
                </p>
              ))}
            </div>
          )}
          <div className="card p-5 text-sm">
            <h3 className="mb-3 font-semibold text-zinc-900">History</h3>
            <ol className="space-y-3 border-l-2 border-brand-100 pl-4">
              {order.timeline.map((t, i) => (
                <li key={i}>
                  <p className="font-medium text-zinc-800">{statusLabel(t.status)}</p>
                  <p className="text-xs text-zinc-500">{dateTime(t.at)}{t.note ? ` · ${t.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
