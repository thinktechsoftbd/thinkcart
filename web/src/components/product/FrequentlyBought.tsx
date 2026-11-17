"use client";

import { useState } from "react";
import { money, withVariant } from "@/lib/format";
import type { ProductCard, ProductDetail } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { PlusIcon } from "@/components/ui/Icons";
import { ProductImage } from "./ProductImage";

export function FrequentlyBought({ product, others }: { product: ProductDetail; others: ProductCard[] }) {
  const main = product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const items = [
    { key: `main-${main.variantId}`, variantId: main.variantId, name: withVariant(product.name, main.title), price: main.price, image: product.images[0]?.url ?? null, inStock: main.inStock },
    ...others.map((o) => ({ key: `o-${o.defaultVariantId}`, variantId: o.defaultVariantId, name: withVariant(o.name, o.variantTitle), price: o.price, image: o.imageUrl, inStock: o.inStock })),
  ];
  const [picked, setPicked] = useState(() => new Set(items.filter((i) => i.inStock).map((i) => i.key)));
  const [busy, setBusy] = useState(false);
  const { add, setOpen } = useCart();
  const chosen = items.filter((i) => picked.has(i.key));
  const total = chosen.reduce((sum, i) => sum + i.price, 0);

  async function addAll() {
    setBusy(true);
    for (const item of chosen) {
      if (!(await add(item.variantId, 1, { openDrawer: false, name: item.name }))) break;
    }
    setBusy(false);
    setOpen(true);
  }

  return (
    <section className="card p-5">
      <h2 className="mb-4 text-lg font-bold text-zinc-900">Frequently bought together</h2>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          {items.map((item, i) => (
            <div key={item.key} className="flex items-center gap-3">
              {i > 0 && <PlusIcon size={18} className="text-zinc-400" />}
              <label className={`flex w-44 cursor-pointer gap-2 rounded-xl border p-2.5 ${picked.has(item.key) ? "border-brand-500 bg-brand-50/50" : "border-zinc-200"}`}>
                <input
                  type="checkbox"
                  className="mt-1 accent-brand-700"
                  checked={picked.has(item.key)}
                  disabled={!item.inStock}
                  onChange={(e) => {
                    const next = new Set(picked);
                    if (e.target.checked) next.add(item.key);
                    else next.delete(item.key);
                    setPicked(next);
                  }}
                />
                <ProductImage src={item.image} alt={item.name} className="h-12 w-12 shrink-0" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-xs font-medium text-zinc-800">{item.name}</span>
                  <span className="text-sm font-semibold text-brand-800">{money(item.price)}</span>
                </span>
              </label>
            </div>
          ))}
        </div>
        <div className="lg:ml-auto lg:text-right">
          <p className="text-sm text-zinc-600">
            Total for {chosen.length} item{chosen.length === 1 ? "" : "s"}: <span className="text-lg font-bold text-zinc-900">{money(total)}</span>
          </p>
          <button type="button" onClick={addAll} disabled={busy || chosen.length === 0} className="btn-accent mt-2">
            {busy ? "Adding…" : `Add ${chosen.length} item${chosen.length === 1 ? "" : "s"} to cart`}
          </button>
        </div>
      </div>
    </section>
  );
}
