"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { demandDate, demandNumber, type DemandBucket } from "../lib/product-dynamics";

export type DemandSeries = { id: "orders" | "showcase" | "seller" | "competitor" | "stock" | "ads"; color: string };
export const DEMAND_LEFT = 68;
export const DEMAND_RIGHT = 72;

export function DemandChartArea({ buckets, series, title, priceScale = false, height, showTimeAxis, syncId, activeTime, onHover }: {
  buckets: DemandBucket[];
  series: DemandSeries[];
  title: string;
  priceScale?: boolean;
  height: number;
  showTimeAxis: boolean;
  syncId: string;
  activeTime: number | null;
  onHover: (time: number | null) => void;
}) {
  const start = buckets[0]?.start ?? 0;
  const end = buckets[buckets.length - 1]?.end ?? 1;
  const observations = priceScale ? buckets.flatMap((bucket) => series.flatMap((s) => bucket[s.id] === null ? [] : [bucket[s.id] as number])) : [];
  let priceDomain: [number, number] = [0, 1];
  if (observations.length) {
    const min = Math.min(...observations), max = Math.max(...observations);
    const padding = Math.max((max - min) * 0.15, max * 0.01, 1);
    priceDomain = [Math.max(0, Math.floor(min - padding)), Math.ceil(max + padding)];
  }
  return <div className="relative" style={{ height: height + (showTimeAxis ? 30 : 0) }} aria-label={title || "Временная ось"}>
    {title && <div className="pointer-events-none absolute top-2 z-10 text-[11px] font-medium text-[var(--sub)]" style={{ left: DEMAND_LEFT }}>{title}</div>}
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <ComposedChart data={buckets} margin={{ top: title ? 30 : 0, bottom: 0, left: DEMAND_LEFT, right: 8 }}
        syncId={syncId} syncMethod="value" accessibilityLayer
        onMouseMove={(state) => {
          const time = state.activeLabel == null ? null : Number(state.activeLabel);
          onHover(time !== null && Number.isFinite(time) ? time : null);
        }} onMouseLeave={() => onHover(null)}>
        {series.length > 0 && <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.45} strokeDasharray="2 5" />}
        <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow
          hide={!showTimeAxis} height={showTimeAxis ? 30 : 0}
          ticks={buckets.filter((_, i) => i % Math.max(1, Math.ceil(buckets.length / 7)) === 0).map((b) => b.time)}
          tickFormatter={(value) => demandDate(buckets.find((b) => b.time === value)?.start ?? value)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis orientation="right" width={64} domain={priceScale ? priceDomain : series.length ? [0, "auto"] : [0, 1]}
          allowDataOverflow={priceScale} allowDecimals={priceScale} tickCount={4}
          tick={series.length ? { fill: "var(--muted-foreground)", fontSize: 10 } : false}
          tickFormatter={(value) => demandNumber(value)} axisLine={false} tickLine={false} />
        <Tooltip cursor={false} content={() => null} />
        {activeTime !== null && <ReferenceLine x={activeTime} stroke="var(--sub)" strokeDasharray="3 3" />}
        {series.map((s) => s.id === "orders" ? <Bar key={s.id} dataKey={s.id} fill={s.color} fillOpacity={0.58}
          barSize={Math.max(2, Math.min(16, 360 / buckets.length))} radius={[2, 2, 0, 0]} isAnimationActive={false} /> :
          <Line key={s.id} dataKey={s.id} type={s.id === "stock" ? "stepAfter" : "linear"}
            stroke={s.color} strokeWidth={2} strokeDasharray={s.id === "competitor" ? "5 4" : undefined}
            dot={buckets.length <= 3 ? { r: 3 } : false} activeDot={false} connectNulls={false} isAnimationActive={false} />)}
        {!series.length && <Line dataKey="orders" stroke="transparent" dot={false} activeDot={false} isAnimationActive={false} />}
      </ComposedChart>
    </ResponsiveContainer>
  </div>;
}
