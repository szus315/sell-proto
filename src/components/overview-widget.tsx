"use client";

import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { demandNumber } from "../lib/product-dynamics";

export function OverviewWidget({ title, open, children }: { title: string; open: () => void; children: ReactNode }) {
  return <section className="pc-panel flex min-w-0 flex-col">
    <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-3 py-2">
      <h2 className="text-xs font-medium">{title}</h2>
      <button className="pc-icon" onClick={open} aria-label={`Открыть подраздел: ${title}`} title={`Открыть: ${title}`}><ArrowUpRight size={15} /></button>
    </div>
    {children}
  </section>;
}

export function overviewChange(now: number | null, before: number | null, percentagePoints = false) {
  if (now === null || before === null) return "Нет данных для сравнения";
  if (!percentagePoints && before === 0) return now === 0 ? "Без изменений" : "База сравнения — 0";
  const delta = percentagePoints ? now - before : (now - before) / Math.abs(before) * 100;
  if (Number(delta.toFixed(1)) === 0) return "Без изменений";
  return `${delta > 0 ? "+" : ""}${demandNumber(delta)}${percentagePoints ? " п.п." : "%"}`;
}

export function overviewChangeColor(now: number | null, before: number | null, percentagePoints = false) {
  if (now === null || before === null || overviewChange(now, before, percentagePoints) === "Без изменений") return "text-muted-foreground";
  return now > before ? "text-[var(--success)]" : now < before ? "text-[var(--error)]" : "text-muted-foreground";
}
