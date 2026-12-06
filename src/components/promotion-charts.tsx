"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { DAY, demandDate, demandNumber, type Grain } from "../lib/product-dynamics";
import { promotionBuckets, type PromotionBucket, type PromotionDay } from "../lib/product-promotion";

const LEFT = 16, RIGHT = 62;
const areas = [
  { id: "orders", label: "Структура заказов", color: "var(--copper)" },
  { id: "spend", label: "Рекламные расходы", color: "var(--copper)" },
  { id: "efficiency", label: "Эффективность", color: "#7e9fbd" },
  { id: "participation", label: "Участие в рекламе", color: "var(--warning)" },
] as const;
type AreaKind = "orders" | "spend" | "efficiency";
const Plot = memo(function Plot({ rows, kind, campaign }: { rows: PromotionBucket[]; kind: AreaKind; campaign: boolean }) {
  const start = rows[0]?.start ?? 0, end = rows.at(-1)?.end ?? 1;
  return <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <ComposedChart data={rows} margin={{ left: LEFT, right: 6, top: 26, bottom: 4 }} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="2 5" />
      <XAxis hide type="number" dataKey="time" scale="time" domain={[start, end]} allowDataOverflow />
      <YAxis orientation="right" width={56} domain={[0, "auto"]} allowDecimals={kind !== "orders"} tickCount={4} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={v => demandNumber(v) + (kind === "efficiency" ? "%" : "")} />
      {kind === "orders" && <><Bar dataKey="adOrders" stackId="orders" fill="var(--copper)" maxBarSize={28} isAnimationActive={false} />{!campaign && <Bar dataKey="others" stackId="orders" fill="var(--muted-foreground)" fillOpacity={0.55} maxBarSize={28} isAnimationActive={false} />}</>}
      {kind === "spend" && <Bar dataKey="spend" fill="var(--copper)" fillOpacity={0.8} maxBarSize={28} isAnimationActive={false} />}
      {kind === "efficiency" && <><Line dataKey="drr" type="linear" stroke="var(--copper)" strokeWidth={2} dot={rows.length < 3 ? { r: 2 } : false} activeDot={false} connectNulls={false} isAnimationActive={false} />{!campaign && <Line dataKey="totalDrr" type="linear" stroke="#7e9fbd" strokeWidth={1.7} strokeDasharray="5 4" dot={rows.length < 3 ? { r: 2 } : false} activeDot={false} connectNulls={false} isAnimationActive={false} />}</>}
    </ComposedChart>
  </ResponsiveContainer>;
});
const rangeLabel = (b: PromotionBucket) => b.days === 1 ? demandDate(b.start) : `${demandDate(b.start)} — ${demandDate(b.end - DAY)}`;
const value = (n: number | null, suffix = "") => n === null ? "Нет данных" : `${demandNumber(n)}${suffix}`;

export function PromotionCharts({ days, campaign }: { days: PromotionDay[]; campaign: boolean }) {
  const [grain, setGrain] = useState<Grain>("day");
  const [visible, setVisible] = useState<string[]>(areas.map(a => a.id));
  const [active, setActive] = useState<number | null>(null);
  const pending = useRef<number | null>(null), frame = useRef<number | null>(null);
  const rows = useMemo(() => promotionBuckets(days, grain), [days, grain]);
  const inspect = useCallback((index: number | null) => {
    pending.current = index;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { setActive(pending.current); frame.current = null; });
  }, []);
  useEffect(() => { setActive(null); pending.current = null; if (frame.current !== null) cancelAnimationFrame(frame.current); frame.current = null;
    return () => { if (frame.current !== null) cancelAnimationFrame(frame.current); frame.current = null; };
  }, [rows]);
  const start = rows[0]?.start ?? 0, end = rows.at(-1)?.end ?? 1;
  const position = (b: PromotionBucket) => (b.time - start) / (end - start) * 100;
  const selected = active === null ? null : rows[active];
  const plots = areas.filter(a => a.id !== "participation" && visible.includes(a.id));
  return <div className="relative flex h-full min-h-0 min-w-0 flex-col">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] p-3">
      <div className="flex flex-wrap gap-x-3 gap-y-2">{areas.map(a => <button key={a.id} onClick={() => setVisible(old => old.includes(a.id) ? old.filter(id => id !== a.id) : [...old, a.id])} aria-pressed={visible.includes(a.id)} className={`flex items-center gap-1.5 text-[10px] ${visible.includes(a.id) ? "" : "text-muted-foreground"}`}><span className="h-2.5 w-2.5 rounded-[3px] border" style={{ borderColor: a.color, background: visible.includes(a.id) ? a.color : "transparent" }} />{a.id === "orders" && campaign ? "Заказы с рекламы" : a.label}</button>)}</div>
      <div className="flex gap-1">{([['day', 'Дни'], ['week', 'Недели'], ['month', 'Месяцы']] as const).map(([id, label]) => <button key={id} aria-pressed={grain === id} onClick={() => setGrain(id)} className={`rounded px-2 py-1 text-[10px] ${grain === id ? "bg-[var(--selected)] text-[var(--copper)]" : "text-muted-foreground"}`}>{label}</button>)}</div>
    </div>
    {!campaign && rows.some(r => r.others === null) && <p className="shrink-0 px-3 pt-2 text-[10px] text-[var(--warning)]">В интервалах с неполной или несопоставимой атрибуцией структура заказов не рассчитывается.</p>}
    <div className="promotion-scroll min-h-0 flex-1 overflow-auto overscroll-contain">
      <div className="flex h-full min-h-[420px] flex-col" style={{ minWidth: Math.max(520, rows.length * 20 + LEFT + RIGHT) }}>
        {plots.map(area => <div key={area.id} className="relative min-h-[105px] flex-1 border-b border-[var(--line)]">
          <div className="pointer-events-none absolute left-4 top-1.5 z-10 flex gap-3 text-[10px] text-muted-foreground">
            {area.id === "orders" ? <><span className="text-[var(--copper)]">Заказы с рекламы · шт</span>{!campaign && <span>Остальные заказы</span>}</> : area.id === "spend" ? "Рекламные расходы · ₽" : <><span className="text-[var(--copper)]">━ ДРР</span>{!campaign && <span className="text-[#7e9fbd]">┄ Общая ДРР</span>}</>}
          </div>
          <div className="pointer-events-none absolute inset-0"><Plot rows={rows} kind={area.id as AreaKind} campaign={campaign} /></div>
          <div className="absolute bottom-1 top-[26px]" style={{ left: LEFT, right: RIGHT }} tabIndex={0} aria-label={`${area.label}: стрелки влево и вправо выбирают интервал`}
            onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); const time = start + (event.clientX - rect.left) / rect.width * (end - start); const index = rows.findIndex(b => b.end > time); inspect(index < 0 ? rows.length - 1 : index); }}
            onPointerLeave={() => inspect(null)} onBlur={() => inspect(null)} onKeyDown={event => { if (event.key === "Escape") inspect(null); if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); inspect(Math.max(0, Math.min(rows.length - 1, active === null ? 0 : active + (event.key === "ArrowRight" ? 1 : -1)))); } }}>
            {selected && <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[var(--sub)]" style={{ left: `${position(selected)}%` }} />}
          </div>
        </div>)}
        {!plots.length && <div className="flex min-h-[80px] flex-1 items-center justify-center text-xs text-muted-foreground">Выберите области в легенде</div>}
        {visible.includes("participation") && <div className="shrink-0 pt-3">
          <div className="mb-2 flex items-center gap-3 pl-4 text-[10px]"><b className="font-medium">Участие в рекламе</b>{[["var(--warning)", "Участвовал"], ["var(--muted)", "Не участвовал"], ["var(--muted-foreground)", "Нет данных"]].map(([color, label]) => <span key={label} className="flex items-center gap-1 text-muted-foreground"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color }} />{label}</span>)}</div>
          <div className="relative h-6" style={{ marginLeft: LEFT, marginRight: RIGHT }}>{rows.map((b, i) => <button key={b.time} aria-label={`${rangeLabel(b)}: участие ${b.on} дн., без участия ${b.off} дн., нет данных ${b.unknown} дн.`} className={`absolute top-0 h-4 w-4 -translate-x-1/2 rounded-[2px] ${active === i ? "ring-1 ring-[var(--foreground)]" : ""}`} style={{ left: `${position(b)}%`, background: `linear-gradient(to right, var(--warning) 0% ${b.on / b.days * 100}%, var(--muted) ${b.on / b.days * 100}% ${(b.on + b.off) / b.days * 100}%, var(--muted-foreground) ${(b.on + b.off) / b.days * 100}% 100%)` }} onPointerEnter={() => inspect(i)} onPointerLeave={() => inspect(null)} onFocus={() => inspect(i)} onBlur={() => inspect(null)} />)}</div>
        </div>}
        <div className="relative h-7 shrink-0 text-[10px] text-muted-foreground" style={{ marginLeft: LEFT, marginRight: RIGHT }}>{rows.filter((_, i) => i % Math.max(1, Math.ceil(rows.length / 6)) === 0).map(b => <span key={b.time} className="absolute top-1 -translate-x-1/2 whitespace-nowrap" style={{ left: `${position(b)}%` }}>{demandDate(b.start)}</span>)}</div>
      </div>
    </div>
    {selected && <div className="pointer-events-none absolute right-3 top-14 z-20 w-64 rounded-md border border-[var(--border)] bg-[var(--card)] p-3 text-[10px] shadow-lg" role="status">
      <b className="mb-2 block font-medium">{rangeLabel(selected)}</b>
      <div className="flex justify-between"><span>Заказы с рекламы</span><span>{value(selected.adOrders, " шт")}</span></div>
      {!campaign && <div className="flex justify-between"><span>Остальные заказы</span><span>{value(selected.others, " шт")}</span></div>}
      <div className="flex justify-between"><span>Рекламные расходы</span><span>{value(selected.spend, " ₽")}</span></div>
      <div className="flex justify-between"><span>ДРР</span><span>{value(selected.drr, "%")}</span></div>
      {!campaign && <div className="flex justify-between"><span>Общая ДРР</span><span>{value(selected.totalDrr, "%")}</span></div>}
      <div className="mt-2 border-t border-[var(--line)] pt-2">Участие: {selected.on} дн. · без участия: {selected.off} дн. · нет данных: {selected.unknown} дн.</div>
      {selected.adRevenue === 0 && <div className="mt-1 text-muted-foreground">ДРР не определена: рекламная выручка равна нулю.</div>}
      {!campaign && !selected.comparable && <div className="mt-1 text-[var(--warning)]">Атрибуция несопоставима с общими заказами.</div>}
    </div>}
  </div>;
}
