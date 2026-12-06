"use client";

import { useEffect, useState } from "react";
import type { Method } from "../lib/product-economics";

const storageKey = "sellcenter.products.economics.method";
let lastMethod: Method = { mode: "actual", basis: "sale" };

export function useEconomicsMethod() {
  const [method, setMethod] = useState<Method | null>(null);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (stored && ["actual", "forecast"].includes(stored.mode) && ["order", "sale"].includes(stored.basis)) {
        lastMethod = { mode: stored.mode, basis: stored.basis };
      }
    } catch { /* Use the last in-memory selection if browser storage is unavailable. */ }
    setMethod(lastMethod);
  }, []);
  function select(next: Method) {
    lastMethod = next;
    setMethod(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Selection remains available for this session. */ }
  }
  return [method, select] as const;
}
