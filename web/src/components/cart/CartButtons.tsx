"use client";

import { money } from "@/lib/format";
import { CartIcon, PackageIcon } from "@/components/ui/Icons";
import { useCart } from "./CartProvider";

/** Header cart icon with the item count. */
export function CartButton() {
  const { cart, setOpen } = useCart();
  const count = cart?.itemCount ?? 0;
  return (
    <button type="button" onClick={() => setOpen(true)} className="relative flex flex-col items-center gap-0.5 text-xs text-zinc-700 hover:text-brand-700" aria-label={`Cart, ${count} items`}>
      <span className="relative">
        <CartIcon size={24} />
        <span className="absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      </span>
      <span className="hidden sm:block">Cart</span>
    </button>
  );
}

/** Sticky cart summary on the right edge of the screen. */
export function FloatingCart() {
  const { cart, setOpen } = useCart();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="fixed top-1/2 right-0 z-40 hidden -translate-y-1/2 flex-col items-center overflow-hidden rounded-l-xl shadow-lg 2xl:flex"
      aria-label="Open cart"
    >
      <span className="flex w-20 flex-col items-center gap-1 bg-accent-500 px-2 py-2.5 text-white">
        <PackageIcon size={22} />
        <span className="text-xs font-semibold">{cart?.itemCount ?? 0} items</span>
      </span>
      <span className="w-20 bg-white px-2 py-1.5 text-center text-xs font-bold text-accent-600">{money(cart?.subtotal ?? 0)}</span>
    </button>
  );
}
