"use client";

import { memo, useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { demandDate } from "../lib/product-dynamics";
import { competitorNumber, type RivalBucket, type RivalSummary } from "../lib/product-competitors";

export const RIVAL_LEFT = 112;
export const RIVAL_RIGHT = 56;
type ChartSeries = { id: string; color: string; name: string };
type ChartRow = { time: number; [key: string]: number | null };
type PlotProps = { rows: ChartRow[]; lines: ChartSeries[]; domain: [number, number]; start: number; end: number; kind: "price" | "sales" | "share"; highlight: string | null };
const RivalPlot = memo(function RivalPlot({ rows, lines, domain, start, end, kind, highlight }: PlotProps) {
  return <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <ComposedChart data={rows} margin={{ left: RIVAL_LEFT, right: 8, top: 28, bottom: 0 }} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.45} strokeDasharray="2 5" />
      <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow hide={kind === "price"} height={kind === "price" ? 0 : 28}
        ticks={rows.filter((_, i) => i % Math.max(1, Math.ceil(rows.length / 6)) === 0).map((r) => r.time)}
        tickFormatter={(value) => demandDate(value)} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
      <YAxis orientation="right" width={48} domain={domain} allowDataOverflow tickCount={4} tickFormatter={(value) => competitorNumber(value, kind === "share" ? "%" : "")}
        tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
      {kind !== "share" && lines.map((line) => <Line key={`gap-${line.id}`} dataKey={line.id} type="linear" stroke={line.color}
        strokeWidth={highlight === line.id ? 2.5 : 1.6} strokeOpacity={highlight && highlight !== line.id ? 0.08 : 0.35}
        strokeDasharray={line.id === "median" ? "1 5" : "3 5"} dot={false} activeDot={false} connectNulls isAnimationActive={false} />)}
      {lines.map((line) => kind === "share" ? <Area key={line.id} dataKey={line.id} stackId="share" type="linear" stroke={line.color} fill={line.color}
        strokeWidth={highlight === line.id ? 2 : 1} fillOpacity={highlight && highlight !== line.id ? 0.13 : 0.45} strokeOpacity={highlight && highlight !== line.id ? 0.25 : 1}
        isAnimationActive={false} connectNulls={false} activeDot={false} /> : <Line key={line.id} dataKey={line.id} type="linear" stroke={line.color}
        strokeWidth={highlight === line.id ? 2.5 : 1.6} strokeOpacity={highlight && highlight !== line.id ? 0.2 : 1}
        strokeDasharray={line.id === "median" ? "5 4" : undefined} dot={rows.length < 3 ? { r: 2 } : false} activeDot={false} connectNulls={false} isAnimationActive={false} />)}
    </ComposedChart>
  </ResponsiveContainer>;
});

export function CompetitorHistoryArea({ buckets, selected, all, kind, showMedian, activeTime, highlight, onInspect }: {
  buckets: RivalBucket[]; selected: RivalSummary[]; all: RivalSummary[]; kind: "price" | "sales" | "share"; showMedian: boolean;
  activeTime: number | null; highlight: string | null; onInspect: (time: number | null, id: string | null) => void;
}) {
  const { rows, lines, domain } = useMemo(() => {
    const hidden = all.filter((r) => !selected.some((s) => s.id === r.id));
    const lines: ChartSeries[] = selected.map((r) => ({ id: r.id, name: r.name, color: r.color }));
    if (kind === "price" && showMedian) lines.push({ id: "median", name: "Медиана", color: "var(--sub)" });
    if (kind === "share" && hidden.length) lines.push({ id: "others", name: "Остальные", color: "var(--muted-foreground)" });
    const rows: ChartRow[] = buckets.map((bucket) => {
      const row: ChartRow = { time: bucket.time };
      for (const rival of selected) row[rival.id] = kind === "price" ? bucket.values[rival.id].price : kind === "sales" ? bucket.values[rival.id].sales : bucket.total && bucket.values[rival.id].sales !== null ? bucket.values[rival.id].sales! / bucket.total * 100 : null;
      row.median = bucket.median;
      row.others = bucket.total ? hidden.reduce((sum, rival) => sum + bucket.values[rival.id].sales!, 0) / bucket.total * 100 : null;
      return row;
    });
    let min = Infinity, max = 0;
    for (const row of rows) for (const line of lines) if (row[line.id] !== null) { min = Math.min(min, row[line.id]!); max = Math.max(max, row[line.id]!); }
    const pad = Math.max(1, (max - (Number.isFinite(min) ? min : 0)) * 0.15, max * 0.01);
    const domain: [number, number] = kind === "share" ? [0, 100] : kind === "price" && Number.isFinite(min) ? [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)] : [0, Math.max(1, Math.ceil(max * 1.15))];
    return { rows, lines, domain };
  }, [buckets, selected, all, kind, showMedian]);
  const start = buckets[0]?.start ?? 0, end = buckets.at(-1)?.end ?? 1;
  const bottom = kind === "price" ? 0 : 28;
  return <div className={`relative min-h-[160px] flex-1 ${kind === "price" ? "" : "border-t border-[var(--line)]"}`}>
    <span className="pointer-events-none absolute top-2 text-[11px] text-[var(--sub)]" style={{ left: RIVAL_LEFT }}>{kind === "price" ? "Цены · ₽" : kind === "share" ? "Продажи · % выборки" : "Продажи · шт"}</span>
    <div className="pointer-events-none absolute inset-0"><RivalPlot rows={rows} lines={lines} domain={domain} start={start} end={end} kind={kind} highlight={highlight} /></div>
    <div className="absolute" tabIndex={0} aria-label={`${kind === "price" ? "Цены" : "Продажи"}: стрелки для выбора даты`}
      style={{ left: RIVAL_LEFT, right: RIVAL_RIGHT, top: 28, bottom }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const time = start + (event.clientX - rect.left) / rect.width * (end - start);
        let low = 0, high = buckets.length - 1;
        while (low < high) { const mid = Math.floor((low + high) / 2); if (buckets[mid].end <= time) low = mid + 1; else high = mid; }
        const row = rows[low]; if (!row) return;
        const yValue = domain[1] - (event.clientY - rect.top) / rect.height * (domain[1] - domain[0]);
        let id: string | null = null, distance = Infinity, cumulative = 0;
        for (const line of lines) {
          const value = row[line.id]; if (value === null) continue;
          if (kind === "share") { if (yValue >= cumulative && yValue <= cumulative + value) id = line.id; cumulative += value; }
          else { const next = Math.abs(yValue - value) / (domain[1] - domain[0]) * rect.height; if (next < distance && next < 12) { id = line.id; distance = next; } }
        }
        onInspect(row.time, id);
      }} onPointerLeave={() => onInspect(null, null)} onBlur={() => onInspect(null, null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") { onInspect(null, null); return; }
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault(); const index = buckets.findIndex((b) => b.time === activeTime);
        const next = index < 0 ? 0 : Math.max(0, Math.min(buckets.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)));
        onInspect(buckets[next]?.time ?? null, null);
      }}>
      {activeTime !== null && <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[var(--sub)]" style={{ left: `${(activeTime - start) / (end - start) * 100}%` }} />}
    </div>
  </div>;
}
