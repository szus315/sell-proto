"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { competitorBuckets, competitorNumber as fmt, type RivalSummary } from "../lib/product-competitors";
import { DAY, demandDate } from "../lib/product-dynamics";
import { CompetitorHistoryArea, RIVAL_LEFT, RIVAL_RIGHT } from "./competitor-history-chart";

export function CompetitorPairHistory({ rivals }: { rivals: RivalSummary[] }) {
  const buckets = useMemo(() => competitorBuckets(rivals, "day"), [rivals]);
  const [inspect, setInspect] = useState<{ time: number | null; id: string | null }>({ time: null, id: null });
  const pending = useRef(inspect), frame = useRef<number | null>(null);
  const onInspect = useCallback((time: number | null, id: string | null) => {
    pending.current = { time, id };
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; setInspect(pending.current); });
  }, []);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  const active = buckets.find(b => b.time === inspect.time);
  const start = buckets[0]?.start ?? 0, end = buckets.at(-1)?.end ?? 1;
  return <div className="relative">
    <div className="overflow-x-auto overscroll-contain" style={{ scrollbarWidth: "thin", scrollbarColor: "var(--border) transparent" }}>
      <div style={{ minWidth: Math.max(580, buckets.length * 14 + RIVAL_LEFT + RIVAL_RIGHT) }}>
        <div className="flex h-[360px] flex-col">
          <CompetitorHistoryArea buckets={buckets} selected={rivals} all={rivals} kind="price" showMedian={false} activeTime={active?.time ?? null} highlight={inspect.id} onInspect={onInspect} />
          <CompetitorHistoryArea buckets={buckets} selected={rivals} all={rivals} kind="sales" showMedian={false} activeTime={active?.time ?? null} highlight={inspect.id} onInspect={onInspect} />
        </div>
        <div className="border-t border-[var(--line)] py-3">
          <div className="mb-2 flex items-center gap-3 px-3 text-[10px]"><b className="font-medium">Наличие товаров</b>{[["var(--success)", "В наличии"], ["var(--error)", "Нет в наличии"], ["var(--muted-foreground)", "Нет данных"]].map(([color, label]) => <span key={label} className="flex items-center gap-1 text-muted-foreground"><i className="h-2 w-2 rounded-sm" style={{ background: color }} />{label}</span>)}</div>
          <div className="flex flex-col gap-1" style={{ marginLeft: RIVAL_LEFT, marginRight: RIVAL_RIGHT }}>
            {rivals.map(r => <div key={r.id} className="relative h-4" role="group" aria-label={`Наличие: ${r.name}`}>
              <span className="absolute flex w-24 items-center gap-1 text-[10px] leading-4" style={{ left: 8 - RIVAL_LEFT }} title={r.name}><i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: r.color }} /><span className="truncate">{r.own ? "Наш товар" : r.name}</span></span>
              {buckets.map(b => { const v = b.values[r.id]; return <button key={b.time} className="absolute top-0 flex h-4 w-3.5 -translate-x-1/2 items-center justify-center" style={{ left: `${(b.time - start) / (end - start) * 100}%` }} aria-label={`${demandDate(b.start)}, ${r.name}: ${v.unknown ? "Нет данных" : v.inStock ? "В наличии" : "Нет в наличии"}`} onPointerEnter={() => onInspect(b.time, r.id)} onPointerLeave={() => onInspect(null, null)} onFocus={() => onInspect(b.time, r.id)} onBlur={() => onInspect(null, null)}><i className="h-2.5 w-2.5 rounded-[2px]" style={{ background: v.unknown ? "var(--muted-foreground)" : v.inStock ? "var(--success)" : "var(--error)", outline: active?.time === b.time ? "1px solid var(--foreground)" : undefined, outlineOffset: 2 }} /></button>; })}
            </div>)}
          </div>
        </div>
      </div>
    </div>
    {active && <div className="pointer-events-none absolute right-3 top-2 z-20 rounded border border-[var(--border)] bg-[var(--card)] p-2 text-[10px] shadow-lg" role="status"><b>{demandDate(active.start)}{active.days > 1 ? ` — ${demandDate(active.end - DAY)}` : ""}</b>{rivals.map(r => { const v = active.values[r.id]; return <div key={r.id} className="mt-1"><span style={{ color: r.color }}>{r.own ? "Наш товар" : r.name.split(" · ").at(-1)}</span><div>Цена: {v.price === null ? "Нет данных" : fmt(v.price, " ₽")} · продажи: {v.sales === null ? "Нет данных" : fmt(v.sales, " шт")}</div><div>{v.unknown ? "Наличие неизвестно" : v.inStock ? "В наличии" : "Нет в наличии"}</div></div>; })}</div>}
  </div>;
}
