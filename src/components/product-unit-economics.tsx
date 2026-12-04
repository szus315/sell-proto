"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Segmented } from "../../components/products-ui";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { amountLabel, ratioLabel, shareOf, expenses, totals, type Economics, type ExpenseId } from "../lib/product-economics";

export function ProductUnitEconomics({ current, previous }: { current: Economics; previous: Economics }) {
  const [unit, setUnit] = useState("period");
  const [excluded, setExcluded] = useState<Set<ExpenseId>>(new Set());
  const [active, setActive] = useState<string | null>(null);
  const result = totals(current, excluded), before = totals(previous, excluded);
  const perUnit = unit === "unit";
  const display = (amount: number | null, data: Economics) =>
    amountLabel(amount === null ? null : perUnit ? data.sold ? amount / data.sold : null : amount, perUnit);
  const rows = [
    { id: "revenue", label: "Выручка", color: "var(--foreground)", now: current.revenue, prev: previous.revenue },
    ...expenses.map((item) => ({ ...item, now: current.costs[item.id].amount, prev: previous.costs[item.id].amount })),
    { id: "profit", label: "Прибыль", color: "var(--success)", now: result.profit, prev: before.profit },
  ];
  const segments = rows.filter((row) => row.id !== "revenue" && !excluded.has(row.id as ExpenseId) && row.now !== null && row.now > 0);
  const scale = Math.max(current.revenue, result.knownCosts, 1);
  function toggle(id: ExpenseId) {
    setExcluded((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  return (
    <section className="pc-panel overflow-hidden" aria-labelledby="unit-title">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-3">
        <h2 id="unit-title" className="text-sm font-semibold">Unit-экономика</h2>
        <div className="flex flex-wrap items-center gap-3">
          {excluded.size > 0 && <div className="flex items-center gap-2 text-xs" role="status">
            <span className="text-[var(--warning)]">Моделирование · {excluded.size}</span>
            <button className="text-[var(--copper)] hover:underline" onClick={() => setExcluded(new Set())}>Сбросить</button>
          </div>}
          <Segmented label="Масштаб unit-экономики" value={unit} onChange={setUnit}
            options={[["period", "За период"], ["unit", "На единицу"]]} />
        </div>
      </div>
      <div className="px-4 pb-3">
        <div className="relative" aria-label="Распределение выручки">
          <div className="flex h-7 overflow-hidden rounded bg-[var(--muted)]">
            {segments.map((row) => <Tooltip key={row.id}>
              <TooltipTrigger
                aria-label={`${row.label}: ${display(row.now, current)}, ${ratioLabel(shareOf(row.now, current.revenue))}`}
                className="h-full shrink-0 transition-opacity focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[var(--foreground)]"
                style={{ width: `${row.now! / scale * 100}%`, background: row.color, opacity: active && active !== row.id ? 0.35 : 1 }}
                onMouseEnter={() => setActive(row.id)} onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(row.id)} onBlur={() => setActive(null)} />
              <TooltipContent className="block max-w-80">
                <b>{row.label}</b>
                <div>{display(row.now, current)} · {ratioLabel(shareOf(row.now, current.revenue))} выручки</div>
                {row.id === "profit" ? <div className="mt-1">Выручка минус включённые расходы. Налоги не учитываются.</div> :
                  current.costs[row.id as ExpenseId].parts.map((part) => <div key={part.label} className="mt-1 flex justify-between gap-4">
                    <span>{part.label}</span><span>{display(part.amount, current)}</span>
                  </div>)}
              </TooltipContent>
            </Tooltip>)}
          </div>
          {result.knownCosts > current.revenue && current.revenue > 0 && <div
            className="pointer-events-none absolute top-0 h-7 border-l-2 border-dashed border-[var(--foreground)]"
            style={{ left: `${current.revenue / scale * 100}%` }} />}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-[var(--muted-foreground)]">
          <span>0%</span>
          <span>{result.knownCosts > current.revenue ? `Расходы ${ratioLabel(shareOf(result.knownCosts, current.revenue))} · пунктир — 100% выручки` : "100% выручки"}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {rows.filter((row) => row.id !== "revenue").map((row) => <button key={row.id}
            className={`flex items-center gap-1.5 text-[10px] transition-colors transition-opacity ${active === row.id ? "text-[var(--foreground)]" : "text-[var(--sub)]"}`}
            style={{ opacity: excluded.has(row.id as ExpenseId) || active && active !== row.id ? 0.4 : 1 }}
            onMouseEnter={() => setActive(row.id)} onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(row.id)} onBlur={() => setActive(null)}>
            <span className="h-1.5 w-1.5 rounded-sm" style={{ background: row.id === "profit" && (result.profit ?? 0) < 0 ? "var(--error)" : row.color }} />
            {row.label}
          </button>)}
        </div>
        {!result.complete && <div className="mt-2 text-xs text-[var(--warning)]">Неполные данные · показаны только известные расходы</div>}
        {result.profit !== null && result.profit < 0 && <div className="mt-2 text-xs text-[var(--error)]">Убыток {display(-result.profit, current)} · расходы превышают выручку</div>}
        {current.sold === 0 && perUnit && <div className="mt-2 text-xs text-[var(--muted-foreground)]">Нет продаж для расчёта на единицу</div>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse text-xs tabular-nums">
          <thead className="border-y border-[var(--line)] bg-[var(--elevated)] text-[var(--sub)]">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Показатель</th>
              <th className="px-4 py-2 text-right font-medium">Текущий период</th>
              <th className="px-4 py-2 text-right font-medium">Предыдущий период</th>
              <th className="px-4 py-2 text-right font-medium">Доля</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const expense = expenses.some((item) => item.id === row.id);
              const hidden = excluded.has(row.id as ExpenseId);
              return <tr key={row.id} tabIndex={0}
                onMouseEnter={() => setActive(row.id)} onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(row.id)} onBlur={() => setActive(null)}
                className={`border-b border-[var(--line)] transition-colors last:border-b-0 ${row.id === "profit" ? "border-t-2 border-t-[var(--border)] font-bold" : ""}`}
                style={{ opacity: hidden ? 0.4 : 1, background: active === row.id ? "var(--elevated)" : row.id === "profit" ? "color-mix(in srgb, var(--elevated) 45%, transparent)" : undefined }}>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    {expense ? <button className="shrink-0 text-[var(--sub)] hover:text-[var(--copper)]"
                      aria-label={`${hidden ? "Включить" : "Исключить"} расход: ${row.label}`} aria-pressed={!hidden}
                      title={hidden ? "Вернуть в расчёт" : "Исключить из расчёта"} onClick={() => toggle(row.id as ExpenseId)}>
                      {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button> : <span className="w-[13px]" />}
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-sm"
                      style={{ background: expense ? row.color : undefined }} />
                    <span>{row.label}</span>
                  </div>
                </td>
                <td className={`px-4 py-2 text-right ${row.now === null || (perUnit && !current.sold) ? "text-[var(--sub)]" : expense ? "text-[var(--error)]" : row.id === "revenue" || row.now > 0 ? "text-[var(--success)]" : row.now < 0 ? "text-[var(--error)]" : ""}`}>{display(row.now, current)}</td>
                <td className={`px-4 py-2 text-right ${row.prev === null || (perUnit && !previous.sold) ? "text-[var(--sub)]" : expense ? "text-[var(--error)]" : row.id === "revenue" || row.prev > 0 ? "text-[var(--success)]" : row.prev < 0 ? "text-[var(--error)]" : "text-[var(--sub)]"}`}>{display(row.prev, previous)}</td>
                <td className="px-4 py-2 text-right text-[var(--sub)]">{hidden ? "—" : ratioLabel(shareOf(row.now, current.revenue))}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
