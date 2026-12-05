"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem } from "../../components/ui/dropdown-menu";
import type { Rival } from "../lib/product-competitors";
import { DAY, demandDate } from "../lib/product-dynamics";
import { positionLabel, type SearchDay } from "../lib/search-positions";

const LEFT = 44, RIGHT = 88;
type PositionScale = { max: number; ticks: number[] };
type PlotProps = { days: SearchDay[]; rivals: Rival[]; highlight: string | null; scale: PositionScale };
const PositionPlot = memo(function PositionPlot({ days, rivals, highlight, scale }: PlotProps) {
  const { rows, bridges } = useMemo(() => {
    const rows = days.map((day) => Object.fromEntries([["time", day.time + DAY / 2], ...rivals.map((r) => {
      const o = day.observations[r.id]; return [r.id, o?.kind === "found" ? o.position : null];
    })]));
    // Each confirmed absence ends a segment. Only unknown observations can be bridged.
    const bridges = rivals.flatMap((rival) => {
      const runs: { time: number; position: number | null }[][] = [];
      let run: { time: number; position: number | null }[] = [];
      for (const day of days) {
        const o = day.observations[rival.id];
        if (o?.kind === "outside") { if (run.length) runs.push(run); run = []; }
        else run.push({ time: day.time + DAY / 2, position: o?.kind === "found" ? o.position : null });
      }
      if (run.length) runs.push(run);
      return runs.filter((items) => items.some((v) => v.position === null) && items.filter((v) => v.position !== null).length > 1).map((items, i) => ({ id: `${rival.id}-${i}`, rival, items }));
    });
    return { rows, bridges };
  }, [days, rivals]);
  const start = days[0]?.time ?? 0, end = (days.at(-1)?.time ?? 0) + DAY;
  return <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <ComposedChart data={rows} margin={{ left: 0, right: RIGHT, top: 16, bottom: 0 }} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="2 5" strokeOpacity={0.45} />
      <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow height={28}
        ticks={days.filter((_, i) => i % Math.max(1, Math.ceil(days.length / 6)) === 0).map((d) => d.time + DAY / 2)}
        tickFormatter={(value) => demandDate(value)} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
      <YAxis reversed type="number" domain={[1, scale.max]} allowDataOverflow allowDecimals={false} width={LEFT} ticks={scale.ticks}
        tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
      <ReferenceArea y1={1} y2={10} fill="var(--success)" fillOpacity={0.035} stroke="var(--success)" strokeOpacity={0.15} />
      {bridges.map((bridge) => <Line key={bridge.id} data={bridge.items} dataKey="position" type="linear" stroke={bridge.rival.color} strokeWidth={1.5}
        strokeDasharray="3 5" strokeOpacity={highlight && highlight !== bridge.rival.id ? 0.07 : 0.32} connectNulls dot={false} activeDot={false} isAnimationActive={false} />)}
      {rivals.map((r) => <Line key={r.id} dataKey={r.id} type="linear" stroke={r.color} strokeWidth={highlight === r.id ? 2.8 : r.own ? 2.5 : 1.6}
        strokeOpacity={highlight && highlight !== r.id ? 0.2 : 1} connectNulls={false}
        dot={({ cx, cy, index }) => {
          const i = index ?? -1;
          const isolated = days[i]?.observations[r.id]?.kind === "found" && days[i - 1]?.observations[r.id]?.kind !== "found" && days[i + 1]?.observations[r.id]?.kind !== "found";
          return isolated ? <circle key={i} cx={cx} cy={cy} r={2.5} fill={r.color} opacity={highlight && highlight !== r.id ? 0.2 : 1} /> : <g key={i} />;
        }} activeDot={false} isAnimationActive={false} />)}
    </ComposedChart>
  </ResponsiveContainer>;
});

const LatestPositionLabels = memo(function LatestPositionLabels({ days, rivals, scale, height, highlight }: PlotProps & { height: number }) {
  const groups = useMemo(() => {
    const latest = days.at(-1);
    const points = rivals.flatMap((rival) => {
      const observation = latest?.observations[rival.id];
      return observation?.kind === "found" ? [{ rival, position: observation.position, y: (observation.position - 1) / (scale.max - 1) * height }] : [];
    }).sort((a, b) => a.y - b.y);
    const grouped: { points: typeof points; y: number }[] = [];
    for (const point of points) {
      const last = grouped.at(-1);
      if (last && point.y - last.points.at(-1)!.y < 18) last.points.push(point);
      else grouped.push({ points: [point], y: point.y });
    }
    grouped.forEach((group, index) => {
      const mean = group.points.reduce((sum, point) => sum + point.y, 0) / group.points.length;
      group.y = Math.max(mean, index ? grouped[index - 1].y + 16 : 8);
    });
    for (let i = grouped.length - 1; i >= 0; i--) grouped[i].y = Math.min(grouped[i].y, i === grouped.length - 1 ? height - 8 : grouped[i + 1].y - 16);
    return grouped;
  }, [days, rivals, scale, height]);
  return <div className="pointer-events-none absolute bottom-7 right-1 top-4 w-20" aria-label="Последние наблюдаемые позиции">
    {groups.map((group, i) => <span key={i} tabIndex={0} role="note"
      className="pointer-events-auto absolute flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-sm bg-[var(--card)] px-1 text-[10px] leading-4"
      style={{ top: group.y }} title={group.points.map(({ rival, position }) => `${rival.name}: ${position}`).join("\n")}
      aria-label={group.points.map(({ rival, position }) => `${rival.name}: ${position}`).join("; ")}>
      {group.points.slice(0, group.points.length > 3 ? 2 : 3).map(({ rival, position }) => <span key={rival.id} style={{ color: rival.color, opacity: highlight && highlight !== rival.id ? 0.3 : 1 }}>{position}</span>)}
      {group.points.length > 3 && <span className="text-[var(--sub)]">+{group.points.length - 2}</span>}
    </span>)}
  </div>;
});

export function SearchPositionChart({ days, all, selected, phrase, highlighted, toggle }: {
  days: SearchDay[]; all: Rival[]; selected: string[]; phrase: string; highlighted: string | null; toggle: (id: string) => void;
}) {
  const rivals = useMemo(() => all.filter((r) => selected.includes(r.id)), [all, selected]);
  const scale = useMemo<PositionScale>(() => {
    let highest = 10;
    for (const day of days) for (const rival of rivals) {
      const observation = day.observations[rival.id];
      if (observation?.kind === "found") highest = Math.max(highest, observation.position);
    }
    const step = highest <= 12 ? 2 : highest <= 30 ? 5 : highest <= 60 ? 10 : 20;
    const max = Math.ceil(highest / step) * step;
    return { max, ticks: [1, ...Array.from({ length: max / step }, (_, i) => (i + 1) * step)] };
  }, [days, rivals]);
  const [activeTime, setActiveTime] = useState<number | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const plotElement = useRef<HTMLDivElement>(null);
  const [plotHeight, setPlotHeight] = useState(256);
  useEffect(() => {
    const element = plotElement.current;
    if (!element) return;
    const measure = () => setPlotHeight(Math.max(1, element.clientHeight - 44));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const pending = useRef<number | null>(null), frame = useRef<number | null>(null);
  const active = days.find((d) => d.time === activeTime);
  const start = days[0]?.time ?? 0, end = (days.at(-1)?.time ?? 0) + DAY;
  function inspect(time: number | null) {
    if (pending.current === time) return;
    pending.current = time;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; setActiveTime(pending.current); });
  }
  useEffect(() => {
    setActiveTime(null); pending.current = null;
    return () => { if (frame.current !== null) cancelAnimationFrame(frame.current); frame.current = null; };
  }, [days]);
  return <section className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)]" aria-label="История поисковых позиций">
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-3 py-2">
      <div className="min-w-0"><h3 className="truncate text-xs font-medium" title={phrase}>{phrase}</h3><span className="text-[10px] text-[var(--muted-foreground)]">Позиция 1 — сверху · дни</span></div>
      <DropdownMenu>
        <DropdownMenuTrigger className="pc-btn shrink-0">Товары · {selected.length}<ChevronDown size={12} /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-80 min-w-72">
          {all.map((r) => <DropdownMenuCheckboxItem key={r.id} checked={selected.includes(r.id)} closeOnClick={false} onCheckedChange={() => toggle(r.id)}
            onMouseEnter={() => setHovered(r.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(r.id)} onBlur={() => setHovered(null)}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: r.color }} /><span className="line-clamp-2 text-xs">{r.own ? "Наш товар · " : ""}{r.name}</span>
          </DropdownMenuCheckboxItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
      {rivals.slice(0, 5).map((r) => <button key={r.id} className="flex items-center gap-1.5 text-[10px] text-[var(--sub)]" aria-pressed onClick={() => toggle(r.id)}
        onMouseEnter={() => setHovered(r.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(r.id)} onBlur={() => setHovered(null)}>
        <i className="h-2.5 w-2.5 rounded-[2px]" style={{ background: r.color }} />{r.own ? "Наш товар" : r.name.split(" · ").at(-1)}
      </button>)}
      {rivals.length > 5 && <span className="text-[10px] text-[var(--muted-foreground)]">Ещё {rivals.length - 5} · в селекторе товаров</span>}
    </div>
    <div ref={plotElement} className="relative min-h-[220px] flex-1">
      <div className="pointer-events-none absolute inset-0"><PositionPlot days={days} rivals={rivals} scale={scale} highlight={hovered ?? highlighted} /></div>
      <LatestPositionLabels days={days} rivals={rivals} scale={scale} height={plotHeight} highlight={hovered ?? highlighted} />
      <span className="pointer-events-none absolute z-10 rounded-sm bg-[var(--card)] px-1 text-[9px] text-[var(--muted-foreground)]" style={{ left: LEFT + 4, top: 16 + 9 / (scale.max - 1) * plotHeight - 14 }}>ТОП-10</span>
      <div className="absolute" style={{ left: LEFT, right: RIGHT, top: 16, bottom: 28 }} tabIndex={0} role="group" aria-label="История позиций. Стрелки — выбор даты, Escape — закрыть подсказку."
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const index = Math.max(0, Math.min(days.length - 1, Math.floor((event.clientX - rect.left) / rect.width * days.length)));
          inspect(days[index]?.time ?? null);
        }} onPointerLeave={() => inspect(null)} onBlur={() => inspect(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") { inspect(null); return; }
          if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault(); const index = days.findIndex((d) => d.time === activeTime);
          inspect(days[index < 0 ? 0 : Math.max(0, Math.min(days.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)))]?.time ?? null);
        }}>
        {active && <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[var(--sub)]" style={{ left: `${(active.time + DAY / 2 - start) / (end - start) * 100}%` }} />}
        {active && rivals.map((rival) => {
          const observation = active.observations[rival.id];
          return observation?.kind === "found" ? <span key={rival.id} className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: rival.color, left: `${(active.time + DAY / 2 - start) / (end - start) * 100}%`, top: `${(observation.position - 1) / (scale.max - 1) * 100}%`, opacity: (hovered ?? highlighted) && (hovered ?? highlighted) !== rival.id ? 0.2 : 1 }} /> : null;
        })}
      </div>
      {!rivals.length && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[var(--muted-foreground)]">Выберите товары для графика</div>}
      {active && rivals.length > 0 && <div className="pointer-events-none absolute right-4 top-4 z-20 max-w-[94%] rounded border border-[var(--border)] bg-[var(--elevated)] p-2 text-[10px]">
        <b>{demandDate(active.time)} · последнее наблюдение дня</b>
        <div className={rivals.length > 8 ? "mt-1 grid grid-cols-2 gap-x-4" : "mt-1"}>
          {rivals.map((r) => <div key={r.id} className="flex min-w-0 items-center justify-between gap-3 py-0.5">
            <span className="flex min-w-0 items-center gap-1"><i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: r.color }} /><span className="max-w-56 truncate" title={r.name}>{r.own ? "Наш товар · " : ""}{r.name}</span></span>
            <b className="shrink-0">{positionLabel(active.observations[r.id] ?? null)}</b>
          </div>)}
        </div>
        <div className="mt-1 text-[var(--muted-foreground)]">&gt;N — не найден в первых N результатах</div>
      </div>}
    </div>
  </section>;
}
