"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { addToCartAction, getCartAction, removeCartItemAction, setCartQuantityAction } from "@/lib/actions";
import type { ActionResult, Cart } from "@/lib/types";

type Toast = { id: number; message: string; tone: "success" | "error" };

type CartContextValue = {
  cart: Cart | null;
  loading: boolean;
  pending: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (variantId: number, quantity?: number, options?: { openDrawer?: boolean; name?: string }) => Promise<boolean>;
  setQuantity: (variantId: number, quantity: number) => Promise<void>;
  remove: (variantId: number) => Promise<void>;
  refresh: () => Promise<void>;
  notify: (message: string, tone?: Toast["tone"]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const value = use(CartContext);
  if (!value) throw new Error("useCart must be used inside <CartProvider>");
  return value;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, startTransition] = useTransition();

  const notify = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3200);
  }, []);

  const refresh = useCallback(async () => {
    setCart(await getCartAction());
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getCartAction().then((loaded) => {
      if (cancelled) return;
      setCart(loaded);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const apply = useCallback(
    (result: ActionResult<Cart>) => {
      if (result.ok) setCart(result.data);
      else notify(result.error, "error");
      return result.ok;
    },
    [notify],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      pending,
      open,
      setOpen,
      notify,
      refresh,
      add: (variantId, quantity = 1, options) =>
        new Promise<boolean>((resolve) =>
          startTransition(async () => {
            const ok = apply(await addToCartAction(variantId, quantity));
            if (ok) {
              if (options?.openDrawer ?? true) setOpen(true);
              else notify(`${options?.name ?? "Item"} added to cart`);
            }
            resolve(ok);
          }),
        ),
      setQuantity: (variantId, quantity) =>
        new Promise<void>((resolve) =>
          startTransition(async () => {
            apply(await setCartQuantityAction(variantId, quantity));
            resolve();
          }),
        ),
      remove: (variantId) =>
        new Promise<void>((resolve) =>
          startTransition(async () => {
            apply(await removeCartItemAction(variantId));
            resolve();
          }),
        ),
    }),
    [cart, loading, pending, open, notify, refresh, apply],
  );

  return (
    <CartContext value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
              toast.tone === "error" ? "bg-rose-600" : "bg-zinc-900"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </CartContext>
  );
}
