"use client";

import { useState, useTransition } from "react";
import { trackOrderAction } from "@/lib/actions";
import type { OrderDetail } from "@/lib/types";
import { OrderDetailView } from "./OrderDetailView";

export function TrackOrderForm() {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mt-6 space-y-6">
      <form
        action={(formData) =>
          start(async () => {
            setError(null);
            const result = await trackOrderAction(String(formData.get("orderNumber") ?? ""), String(formData.get("phone") ?? ""));
            if (result.ok) setOrder(result.data);
            else {
              setOrder(null);
              setError(result.error);
            }
          })
        }
        className="card grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <label htmlFor="orderNumber" className="label">Order number</label>
          <input id="orderNumber" name="orderNumber" required placeholder="TC100001" className="input uppercase" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Mobile number</label>
          <input id="phone" name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" className="input" />
        </div>
        <button type="submit" disabled={pending} className="btn-primary h-[42px]">{pending ? "Checking…" : "Track"}</button>
        {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-3">{error}</p>}
      </form>
      {order && <OrderDetailView order={order} />}
    </div>
  );
}
