"use client";

import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { aggregateDemand, bucketLabel, demandDate, demandKpis, demandNumber, type DemandDay } from "../lib/product-dynamics";
import { DemandStateMatrix } from "./demand-state-matrix";
import { OverviewWidget, overviewChange } from "./overview-widget";
import "./demand-chart.css";

export function OverviewDemand({ days, before, open }: { days: DemandDay[]; before: ReturnType<typeof demandKpis>; open: () => void }) {
  const current = useMemo(() => demandKpis(days), [days]);
  const buckets = useMemo(() => aggregateDemand(days, "day"), [days]);
  const [active, setActive] = useState<number | null>(null);
  const selected = buckets.find(b => b.time === active);
  const start = buckets[0]?.start ?? 0, end = buckets.at(-1)?.end ?? 1;
  return <OverviewWidget title="Динамика спроса" open={open}>
    <div className="dynamics-chart flex min-h-0 flex-1 flex-col px-3 pt-3 pb-2">
      <div className="mb-2 grid shrink-0 grid-cols-2 gap-3">
        {[{ label: "Темп при наличии", now: current.availablePace, prev: before.availablePace, unit: " шт/дн", percent: false, help: "Заказы в дни известного положительного остатка / число таких дней. При покрытии остатков менее 90% не определяется." },
          { label: "Доступность", now: current.availability, prev: before.availability, unit: "%", percent: true, help: "Дни наличия / дни с известным остатком × 100%. При покрытии менее 90% не определяется. Неизвестные дни не считаются отсутствием товара." }].map(m => <div key={m.label}>
          <Tooltip><TooltipTrigger className="text-[11px] text-[var(--sub)]">{m.label}</TooltipTrigger><TooltipContent>{m.help}</TooltipContent></Tooltip>
          <div className="mt-0.5 text-lg font-semibold">{m.now === null ? "—" : demandNumber(m.now) + m.unit}<span className="ml-2 text-[10px] font-normal text-muted-foreground">{overviewChange(m.now, m.prev, m.percent)}</span></div>
          <div className="text-[10px] text-muted-foreground">Ранее: {m.prev === null ? "—" : demandNumber(m.prev) + m.unit}</div>
        </div>)}
      </div>
      <div className="flex flex-1 flex-col overflow-x-auto" style={{ scrollbarWidth: "thin", scrollbarColor: "var(--border) transparent" }}>
        <div className="flex flex-1 flex-col" style={{ minWidth: Math.max(360, buckets.length * 14 + 112) }}>
          <div className="relative min-h-[140px] flex-1" aria-label="Заказанные единицы по дням">
            <div className="absolute inset-0"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart data={buckets} margin={{ left: 72, right: 0, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="2 5" />
                <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow ticks={buckets.filter((_, i) => i % Math.max(1, Math.ceil(buckets.length / 5)) === 0).map(b => b.time)} tickFormatter={demandDate} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} height={24} />
                <YAxis orientation="right" width={40} allowDecimals={false} tickCount={3} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <Bar dataKey="orders" name="Заказано" fill="var(--d-orders)" maxBarSize={24} isAnimationActive={false} />
                <ChartTooltip cursor={{ fill: "var(--selected)", opacity: 0.4 }} content={({ active, payload }) => {
                  const day = payload?.[0]?.payload;
                  return active && day ? <div className="rounded border border-[var(--border)] bg-[var(--card)] p-2 text-xs"><b>{demandDate(day.start)}</b><div>Заказано: {demandNumber(day.orders)} шт</div><div>Остаток: {day.stock === null ? "Нет данных" : `${demandNumber(day.stock)} шт`}</div></div> : null;
                }} />
              </ComposedChart>
            </ResponsiveContainer></div>
          </div>
          <DemandStateMatrix buckets={buckets} start={start} end={end} left={72} right={40} showStock showAds={false} activeTime={active} onHover={setActive} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>Без остатка: <b className={current.out ? "text-[var(--warning)]" : "font-medium"}>{demandNumber(current.out)} дн</b></span>
        <div className="flex gap-2">{[["var(--d-stock)", "В наличии"], ["var(--error)", "Нет остатка"], ["var(--muted-foreground)", "Нет данных"]].map(([color, label]) => <span key={label} className="flex items-center gap-1"><i className="h-2 w-2 rounded-[2px]" style={{ background: color }} />{label}</span>)}</div>
      </div>
      <div className="mt-1 min-h-4 text-[10px] text-muted-foreground" aria-live="polite">{selected ? `${bucketLabel(selected)} · ${selected.unknownStock ? "Остаток неизвестен" : selected.inStock ? "В наличии" : "Без остатка"}` : current.unknownDays ? `Покрытие остатков: ${demandNumber(current.coverage * 100)}% · нет данных: ${current.unknownDays} дн` : ""}</div>
    </div>
  </OverviewWidget>;
}
