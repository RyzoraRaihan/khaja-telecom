"use client";

import { useEffect } from "react";
import { useCart } from "./cart-provider";

export function ClearCartOnSuccess() {
  const { clearCart } = useCart();
  useEffect(() => {
    clearCart();
    try {
      localStorage.removeItem("ryzora_coupon_v1");
    } catch {
      // ignore
    }
  }, [clearCart]);
  return null;
}
