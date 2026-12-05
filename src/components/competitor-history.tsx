"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Segmented } from "../../components/products-ui";
import { changeLabel, competitorBuckets, competitorNumber as fmt, sortedRivals, type RivalDataset } from "../lib/product-competitors";
import { DAY, demandDate, type Grain } from "../lib/product-dynamics";
import { Availability } from "./competitor-comparison";
import { CompetitorHistoryArea, RIVAL_LEFT, RIVAL_RIGHT } from "./competitor-history-chart";

export function CompetitorHistory({ data }: { data: RivalDataset }) {
  const [chosen, setChosen] = useState(() => new Set(sortedRivals(data.rivals).slice(0, 4).map((r) => r.id)));
  const [grain, setGrain] = useState<Grain>("day");
  const [mode, setMode] = useState("count");
  const [showMedian, setShowMedian] = useState(true);
  const [inspect, setInspect] = useState<{ time: number | null; id: string | null }>({ time: null, id: null });
  const pending = useRef(inspect), frame = useRef<number | null>(null);
  const onInspect = useCallback((time: number | null, id: string | null) => {
    if (pending.current.time === time && pending.current.id === id) return;
    pending.current = { time, id };
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; setInspect(pending.current); });
  }, []);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  const rivals = useMemo(() => sortedRivals(data.rivals), [data]);
  const selected = useMemo(() => rivals.filter((r) => chosen.has(r.id)), [rivals, chosen]);
  const buckets = useMemo(() => competitorBuckets(data.rivals, grain), [data, grain]);
  const active = buckets.find((b) => b.time === inspect.time);
  const start = buckets[0]?.start ?? 0, end = buckets.at(-1)?.end ?? 1;
  const hidden = rivals.filter((r) => !chosen.has(r.id));
  return <div className="competitor-history-layout grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(210px,1fr)]">
    <div className="relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] p-3">
        <Segmented label="Гранулярность истории конкурентов" value={grain} onChange={(v) => { setGrain(v); onInspect(null, null); }} options={[["day", "Дни"], ["week", "Недели"], ["month", "Месяцы"]]} />
        <Segmented label="Отображение продаж" value={mode} onChange={(v) => { setMode(v); onInspect(null, null); }} options={[["count", "Количество"], ["share", "Доля"]]} />
        <button className={`flex items-center gap-1.5 text-[11px] ${showMedian ? "text-[var(--sub)]" : "text-[var(--muted-foreground)] opacity-50"}`} aria-pressed={showMedian} onClick={() => setShowMedian(!showMedian)}>
          <i className="h-2.5 w-2.5 rounded-[2px] border border-[var(--sub)]" style={{ background: showMedian ? "var(--sub)" : "transparent" }} />Медиана цен
        </button>
      </div>
      <div className="competitor-chart-scroll flex min-h-0 flex-1 flex-col overflow-auto pb-3">
        <div className="flex flex-1 flex-col" style={{ minWidth: Math.max(580, buckets.length * 14 + RIVAL_LEFT + RIVAL_RIGHT) }}>
          <CompetitorHistoryArea buckets={buckets} selected={selected} all={data.rivals} kind="price" showMedian={showMedian}
            activeTime={active?.time ?? null} highlight={inspect.id} onInspect={onInspect} />
          <CompetitorHistoryArea buckets={buckets} selected={selected} all={data.rivals} kind={mode === "share" ? "share" : "sales"} showMedian={false}
            activeTime={active?.time ?? null} highlight={inspect.id} onInspect={onInspect} />
          {mode === "share" && hidden.length > 0 && <div className="shrink-0 px-3 py-1 text-[10px] text-[var(--muted-foreground)]">Остальные · {hidden.length} товаров — включены в доли</div>}
          {buckets.some((b) => b.total === null) && <div className="shrink-0 px-3 py-1 text-[10px] text-[var(--warning)]">Пробелы в истории · доли не рассчитаны для неполных интервалов</div>}
          {!selected.length && <div className="shrink-0 px-3 py-1 text-[11px] text-[var(--muted-foreground)]">Выберите товары в панели справа</div>}
          <div className="mt-2 shrink-0 border-t border-[var(--line)] pt-2">
            <div className="mb-1 flex items-center justify-between gap-3 px-3 text-[10px] text-[var(--sub)]">
              <span className="font-medium">Наличие товаров</span>
              <div className="flex items-center gap-3">
                {[["var(--success)", "в наличии"], ["var(--error)", "нет в наличии"], ["var(--muted-foreground)", "нет данных"]].map(([color, label]) =>
                  <span key={label} className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-[2px]" style={{ background: color }} />{label}</span>)}
              </div>
            </div>
          <div className="flex flex-col gap-1" style={{ marginLeft: RIVAL_LEFT, marginRight: RIVAL_RIGHT }}>
            {selected.map((r) => <div key={r.id} className="relative h-4" role="group" aria-label={`Наличие: ${r.name}`}>
              <span className="absolute top-0 flex w-24 items-center gap-1 text-[10px] leading-4 text-[var(--sub)]" style={{ left: 8 - RIVAL_LEFT }} title={r.name}><i className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: r.color }} /><span className="truncate">{r.own ? "Наш товар" : r.name.split(" · ").at(-1)}</span></span>
              {buckets.map((bucket) => {
                const value = bucket.values[r.id];
                const parts = [{ n: value.inStock, color: "var(--success)" }, { n: value.outStock, color: "var(--error)" }, { n: value.unknown, color: "var(--muted-foreground)" }];
                return <button key={bucket.time} aria-label={`${demandDate(bucket.start)}, ${r.name}: в наличии ${value.inStock} дн, отсутствует ${value.outStock} дн, неизвестно ${value.unknown} дн`}
                  className="absolute top-0 flex h-4 w-3.5 -translate-x-1/2 items-center justify-center" style={{ left: `${(bucket.time - start) / (end - start) * 100}%` }}
                  onMouseEnter={() => onInspect(bucket.time, r.id)} onMouseLeave={() => onInspect(null, null)} onFocus={() => onInspect(bucket.time, r.id)} onBlur={() => onInspect(null, null)}>
                  <span className="flex h-2.5 w-2.5 overflow-hidden rounded-[2px]" style={{ outline: active?.time === bucket.time ? "1px solid var(--foreground)" : undefined, outlineOffset: 2 }}>
                    {parts.filter((part) => part.n).map((part) => <i key={part.color} style={{ width: `${part.n / bucket.days * 100}%`, background: part.color }} />)}
                  </span>
                </button>;
              })}
            </div>)}
          </div>
          </div>
        </div>
      </div>
      {active && <div className="pointer-events-none absolute right-3 top-14 z-30 max-w-[95%] rounded border border-[var(--border)] bg-[var(--elevated)] p-2 text-[10px]">
        <b>{demandDate(active.start)}{active.days > 1 ? ` — ${demandDate(active.end - DAY)}` : ""}</b>
        <div className="mb-1 mt-1 text-[var(--sub)]">Товар · цена · {mode === "share" ? "доля" : "продажи"} · наличие (дн)</div>
        {selected.map((r) => {
          const val = active.values[r.id];
          return <div key={r.id} className="flex items-center justify-between gap-3 py-0.5">
            <span className="flex max-w-36 items-center gap-1 truncate"><i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: r.color }} />{r.own ? "Наш товар" : r.name.split(" · ").at(-1)}</span>
            <span>{val.price === null ? "Нет данных" : fmt(val.price, " ₽")} · {mode === "share" ? fmt(active.total && val.sales !== null ? val.sales / active.total * 100 : null, "%", 1) : val.sales === null ? "Нет данных" : fmt(val.sales, " шт")} · {val.inStock}/{val.outStock}/{val.unknown}</span>
          </div>;
        })}
        {showMedian && <div className="mt-1 border-t border-[var(--border)] pt-1">Медиана конкурентов: {active.median === null ? "Нет данных" : fmt(active.median, " ₽")}</div>}
        {mode === "share" && hidden.length > 0 && <div>Остальные: {fmt(active.total ? hidden.reduce((sum, r) => sum + active.values[r.id].sales!, 0) / active.total * 100 : null, "%", 1)}</div>}
        <div className="mt-1 text-[var(--muted-foreground)]">Наличие: в наличии / отсутствует / нет данных</div>
      </div>}
    </div>
    <aside className="competitor-products flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)]" aria-label="Товары на графиках">
      <div className="border-b border-[var(--line)] px-3 py-2 text-xs text-[var(--sub)]">Товары · {chosen.size} из {rivals.length}</div>
      <div className="min-h-0 flex-1 overflow-auto">
        {rivals.map((r) => {
          const enabled = chosen.has(r.id);
          return <button key={r.id} aria-pressed={enabled}
            className={`flex w-full items-start gap-2 border-b border-[var(--line)] px-3 py-2 text-left ${r.own ? "sticky top-0 z-10" : ""}`}
            style={{ background: inspect.id === r.id && enabled ? "var(--selected)" : "var(--card)", opacity: enabled ? 1 : 0.45 }}
            onClick={() => { setChosen((old) => { const next = new Set(old); if (next.has(r.id)) next.delete(r.id); else next.add(r.id); return next; }); onInspect(null, null); }}
            onMouseEnter={() => onInspect(null, enabled ? r.id : null)} onMouseLeave={() => onInspect(null, null)} onFocus={() => onInspect(null, enabled ? r.id : null)} onBlur={() => onInspect(null, null)}>
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-[2px] border" style={{ borderColor: r.color, background: enabled ? r.color : "transparent" }} />
            <img src={r.img} alt="" className="h-8 w-8 shrink-0 rounded object-cover" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[11px]">{r.own ? "Наш товар · " : ""}{r.name}</span>
              <span className="mt-1 flex justify-between gap-1 text-[10px]"><b>{fmt(r.sales, " шт")}</b><span className={r.change === null ? "text-[var(--sub)]" : r.change >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}>{changeLabel(r.change)}</span></span>
              <Availability value={r.stock} />
            </span>
            {enabled ? <Eye size={11} className="mt-1 shrink-0 text-[var(--muted-foreground)]" /> : <EyeOff size={11} className="mt-1 shrink-0 text-[var(--muted-foreground)]" />}
          </button>;
        })}
      </div>
    </aside>
  </div>;
}
