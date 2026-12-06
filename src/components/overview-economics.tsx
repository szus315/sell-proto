"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { amountLabel, expenses, ratioLabel, shareOf, totals, type Economics, type Method, type ExpenseId } from "../lib/product-economics";
import { OverviewWidget } from "./overview-widget";

export function OverviewEconomics({ data, method, open }: { data: Economics; method: Method; open: () => void }) {
  const result = totals(data);
  const perUnit = (amount: number | null) => amount === null || !data.sold ? null : amount / data.sold;
  const grouped = (ids: ExpenseId[]) => {
    const values = ids.map(id => data.costs[id].amount);
    return { amount: values.every(v => v !== null) ? values.reduce<number>((s, v) => s + v!, 0) : null, known: values.reduce<number>((s, v) => s + (v ?? 0), 0) };
  };
  const groups = [
    { label: "Комиссия", color: expenses[0].color, ...grouped(["commission"]) },
    { label: "Логистика и прочие", color: expenses[2].color, ...grouped(["acquiring", "logistics", "delivery", "returns", "other"]) },
    { label: "Себестоимость", color: expenses[6].color, ...grouped(["cost"]) },
    { label: "Рекламные расходы", color: expenses[7].color, ...grouped(["ads"]) },
    { label: "Прибыль", color: result.profit !== null && result.profit < 0 ? "var(--error)" : "var(--success)", amount: result.profit, known: result.profit ?? 0 },
  ];
  const scale = Math.max(data.revenue, result.knownCosts, 1);
  return <OverviewWidget title="Unit-экономика" open={open}>
    <div className="p-3">
      <div className="flex items-baseline justify-between gap-2"><span className="text-[11px] text-[var(--sub)]">Прибыль на единицу</span><strong className={`text-lg ${result.profit === null ? "" : result.profit < 0 ? "text-[var(--error)]" : result.profit > 0 ? "text-[var(--success)]" : ""}`}>{amountLabel(perUnit(result.profit), true)}</strong></div>
      <div className="mb-2 text-[10px] text-muted-foreground">{method.mode === "actual" ? "Фактическая" : "Прогнозируемая"} · {method.basis === "sale" ? "по дате продажи" : "по дате заказа"}</div>
      {data.sold > 0 ? <>
        <div className="relative" aria-label="Структура выручки на единицу">
          <div className="flex h-5 overflow-hidden rounded bg-[var(--muted)]">{groups.filter(g => g.known > 0).map(g => <Tooltip key={g.label}><TooltipTrigger className="h-full shrink-0" style={{ width: `${g.known / scale * 100}%`, background: g.color }} aria-label={`${g.label}: ${amountLabel(perUnit(g.known), true)}${g.amount === null ? ", известная часть" : ""}`} /><TooltipContent>{g.label}: {amountLabel(perUnit(g.known), true)} · {ratioLabel(shareOf(g.known, data.revenue))} выручки{g.amount === null ? " · только известная часть" : ""}</TooltipContent></Tooltip>)}</div>
          {result.knownCosts > data.revenue && data.revenue > 0 && <span className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[var(--foreground)]" style={{ left: `${data.revenue / scale * 100}%` }} />}
        </div>
        {(result.knownCosts > data.revenue || !result.complete) && <div className="mt-1 text-[10px] text-muted-foreground">{result.knownCosts > data.revenue ? "Пунктир — 100% выручки; расходы выше выручки" : "Только известные расходы; прибыль не определена"}</div>}
      </> : <p className="py-2 text-xs text-muted-foreground">Нет продаж для расчёта на единицу</p>}
      <dl className="mt-2 text-[11px]">
        <div className="flex justify-between border-b border-[var(--line)] py-1"><dt>Выручка на единицу</dt><dd className="text-[var(--success)]">{amountLabel(perUnit(data.revenue), true)}</dd></div>
        {groups.map(g => <div key={g.label} className={`flex justify-between gap-2 py-1 ${g.label === "Прибыль" ? "mt-0.5 border-t border-[var(--line)] font-semibold" : ""}`}><dt className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-sm" style={{ background: g.color }} />{g.label}</dt><dd className={g.amount === null || !data.sold ? "text-muted-foreground" : g.label === "Прибыль" ? g.amount < 0 ? "text-[var(--error)]" : "text-[var(--success)]" : "text-[var(--error)]"}>{amountLabel(perUnit(g.amount), true)}</dd></div>)}
      </dl>
    </div>
  </OverviewWidget>;
}
