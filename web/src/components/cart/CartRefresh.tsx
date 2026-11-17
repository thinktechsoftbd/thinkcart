"use client";

import { useEffect } from "react";
import { useCart } from "./CartProvider";

/** Re-reads the cart once mounted (e.g. after an order empties it on the server). */
export function CartRefresh() {
  const { refresh } = useCart();
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return null;
}
