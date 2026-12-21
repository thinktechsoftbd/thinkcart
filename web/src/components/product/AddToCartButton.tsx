"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { CartIcon } from "@/components/ui/Icons";

export function AddToCartButton({
  productId,
  name,
  inStock,
  quantity = 1,
  appearance = "card",
  buyNow = false,
}: {
  productId: number;
  name: string;
  inStock: boolean;
  quantity?: number;
  appearance?: "card" | "large" | "compact";
  buyNow?: boolean;
}) {
  const { add } = useCart();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    setBusy(true);
    const ok = await add(productId, quantity, { openDrawer: !buyNow && appearance !== "compact", name });
    setBusy(false);
    if (ok && buyNow) router.push("/checkout");
  }

  if (!inStock) {
    return (
      <button type="button" disabled className={appearance === "large" ? "btn-outline w-full" : "w-full rounded-lg border border-zinc-200 py-2 text-sm font-medium text-zinc-400"}>
        Out of stock
      </button>
    );
  }

  if (appearance === "large") {
    return (
      <button type="button" onClick={onClick} disabled={busy} className={`${buyNow ? "btn-accent" : "btn-primary"} h-12 w-full text-base`}>
        {buyNow ? "Buy now" : (<><CartIcon size={18} /> Add to cart</>)}
      </button>
    );
  }

  if (appearance === "compact") {
    return (
      <button type="button" onClick={onClick} disabled={busy} className="inline-flex items-center gap-1 rounded-full bg-accent-500 px-3 py-1 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-60">
        + Add
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-700 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-700 hover:text-white disabled:opacity-60"
    >
      <CartIcon size={16} /> {busy ? "Adding…" : "Add to cart"}
    </button>
  );
}
