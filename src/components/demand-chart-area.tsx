"use client";

import { memo } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { demandDate, demandNumber, type DemandBucket } from "../lib/product-dynamics";

export type DemandSeries = { id: "orders" | "showcase" | "seller" | "competitor" | "stock" | "ads"; color: string };
export const DEMAND_LEFT = 68;
export const DEMAND_RIGHT = 72;

type PlotProps = {
  buckets: DemandBucket[];
  series: DemandSeries[];
  title: string;
  priceScale?: boolean;
  height: number;
  showTimeAxis: boolean;
};

// Hover is deliberately outside Recharts: moving a cursor must not rebuild
// SVG series, axes, domains or the library's per-chart tooltip stores.
const DemandPlot = memo(function DemandPlot({ buckets, series, title, priceScale = false, showTimeAxis }: PlotProps) {
  const start = buckets[0]?.start ?? 0;
  const end = buckets[buckets.length - 1]?.end ?? 1;
  let priceDomain: [number, number] = [0, 1];
  if (priceScale) {
    let min = Infinity, max = -Infinity;
    for (const bucket of buckets) for (const s of series) {
      const value = bucket[s.id];
      if (value !== null) { min = Math.min(min, value); max = Math.max(max, value); }
    }
    if (Number.isFinite(min)) {
      const padding = Math.max((max - min) * 0.15, max * 0.01, 1);
      priceDomain = [Math.max(0, Math.floor(min - padding)), Math.ceil(max + padding)];
    }
  }
  const dates = new Map(buckets.map((bucket) => [bucket.time, bucket.start]));
  return <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <ComposedChart data={buckets} margin={{ top: title ? 30 : 0, bottom: 0, left: DEMAND_LEFT, right: 8 }} accessibilityLayer={false}>
      {series.length > 0 && <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.45} strokeDasharray="2 5" />}
      <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow
        hide={!showTimeAxis} height={showTimeAxis ? 30 : 0}
        ticks={buckets.filter((_, i) => i % Math.max(1, Math.ceil(buckets.length / 7)) === 0).map((b) => b.time)}
        tickFormatter={(value) => demandDate(dates.get(value) ?? value)}
        tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
      <YAxis orientation="right" width={64} domain={priceScale ? priceDomain : series.length ? [0, "auto"] : [0, 1]}
        allowDataOverflow={priceScale} allowDecimals={priceScale} tickCount={4}
        tick={series.length ? { fill: "var(--muted-foreground)", fontSize: 10 } : false}
        tickFormatter={(value) => demandNumber(value)} axisLine={false} tickLine={false} />
      {series.map((s) => s.id === "orders" ? <Bar key={s.id} dataKey={s.id} fill={s.color} fillOpacity={0.58}
        barSize={Math.max(2, Math.min(16, 360 / buckets.length))} radius={[2, 2, 0, 0]} isAnimationActive={false} /> :
        <Line key={s.id} dataKey={s.id} type={s.id === "stock" ? "stepAfter" : "linear"}
          stroke={s.color} strokeWidth={2} strokeDasharray={s.id === "competitor" ? "5 4" : undefined}
          dot={buckets.length <= 3 ? { r: 3 } : false} activeDot={false} connectNulls={false} isAnimationActive={false} />)}
    </ComposedChart>
  </ResponsiveContainer>;
});

export const DemandChartArea = memo(function DemandChartArea({ activeTime, onHover, ...plot }: PlotProps & {
  activeTime: number | null;
  onHover: (time: number | null) => void;
}) {
  const { buckets, title, height, showTimeAxis } = plot;
  const start = buckets[0]?.start ?? 0;
  const end = buckets[buckets.length - 1]?.end ?? 1;
  return <div className="relative" style={{ height: height + (showTimeAxis ? 30 : 0) }} aria-label={title || "Временная ось"}>
    {title && <div className="pointer-events-none absolute top-2 z-10 text-[11px] font-medium text-[var(--sub)]" style={{ left: DEMAND_LEFT }}>{title}</div>}
    <div className="pointer-events-none h-full"><DemandPlot {...plot} /></div>
    <div className="absolute outline-offset-2" tabIndex={0} role="group"
      aria-label={`${title || "Временная ось"}. Стрелки влево и вправо — выбор даты, Escape — скрыть подсказку.`}
      style={{ left: DEMAND_LEFT, right: DEMAND_RIGHT, top: title ? 30 : 0, bottom: showTimeAxis ? 30 : 0 }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const time = start + (event.clientX - rect.left) / rect.width * (end - start);
        let low = 0, high = buckets.length - 1;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          if (buckets[mid].end <= time) low = mid + 1; else high = mid;
        }
        onHover(buckets[low]?.time ?? null);
      }}
      onPointerLeave={() => onHover(null)} onBlur={() => onHover(null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") { onHover(null); return; }
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const index = buckets.findIndex((bucket) => bucket.time === activeTime);
        const next = index < 0 ? 0 : Math.max(0, Math.min(buckets.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)));
        onHover(buckets[next]?.time ?? null);
      }}>
      {activeTime !== null && <div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[var(--sub)]"
        style={{ left: `${(activeTime - start) / (end - start) * 100}%` }} />}
    </div>
  </div>;
});
