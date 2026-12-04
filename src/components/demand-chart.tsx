"use client";

import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented } from "../../components/products-ui";
import { aggregateDemand, bucketLabel, demandDate, demandNumber, type DemandBucket, type DemandDay, type Grain } from "../lib/product-dynamics";
import { DemandStateMatrix } from "./demand-state-matrix";
import "./demand-chart.css";

const series = [
  { id: "orders", label: "Заказы", color: "var(--d-orders)", unit: "шт" },
  { id: "showcase", label: "Витринная цена", color: "var(--d-showcase)", unit: "₽" },
  { id: "seller", label: "Цена продавца", color: "var(--d-seller)", unit: "₽" },
  { id: "competitor", label: "Медиана конкурентов", color: "var(--d-competitor)", unit: "₽" },
  { id: "stock", label: "Остатки", color: "var(--d-stock)", unit: "шт" },
  { id: "ads", label: "Расходы на рекламу", color: "var(--d-ads)", unit: "₽" },
  { id: "advertising", label: "Участие в рекламе", color: "var(--d-ads)", unit: "" },
  { id: "oos", label: "Out of Stock", color: "var(--error)", unit: "" },
] as const;
type SeriesId = typeof series[number]["id"];
type Preset = "general" | "prices" | "stock" | "promotion" | "custom";
const presets: Record<Exclude<Preset, "custom">, SeriesId[]> = {
  general: ["orders", "showcase", "competitor", "advertising", "oos"],
  prices: ["orders", "showcase", "seller", "competitor"],
  stock: ["orders", "stock", "oos"],
  promotion: ["orders", "ads", "advertising"],
};

function DemandTooltip({ bucket, enabled }: { bucket: DemandBucket; enabled: SeriesId[] }) {
  return <div className="min-w-60 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3 text-xs text-[var(--foreground)]">
    <b>{bucketLabel(bucket)}</b>
    <div className="mt-2 flex flex-col gap-1.5">
      {series.filter((s) => enabled.includes(s.id) && s.id !== "oos" && s.id !== "advertising").map((s) => {
        const value = bucket[s.id as "orders" | "showcase" | "seller" | "competitor" | "stock" | "ads"];
        return <div key={s.id} className="flex justify-between gap-5">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[2px]" style={{ background: s.color }} />{s.label}</span>
          <span>{demandNumber(value)}{value !== null ? ` ${s.unit}` : ""}</span>
        </div>;
      })}
    </div>
    <div className="mt-2 border-t border-[var(--border)] pt-2 text-[var(--sub)]">
      {bucket.days === 1 ? <>
        <div>Наличие: {bucket.unknownStock ? "нет данных" : bucket.outStock ? "нет в наличии" : "в наличии"}</div>
        <div>Реклама: {bucket.unknownAds ? "нет данных" : bucket.adDays ? "участвует" : "не участвует"}</div>
      </> : <>
        <div>В наличии: {bucket.inStock} дн · без остатка: {bucket.outStock} дн</div>
        <div>Наличие неизвестно: {bucket.unknownStock} дн</div>
        <div>Реклама: {bucket.adDays} дн · без рекламы: {bucket.days - bucket.adDays - bucket.unknownAds} дн</div>
        <div>Реклама неизвестна: {bucket.unknownAds} дн</div>
      </>}
    </div>
  </div>;
}

export function DemandChart({ data }: { data: DemandDay[] }) {
  const [preset, setPreset] = useState<Preset>("general");
  const [enabled, setEnabled] = useState<SeriesId[]>(presets.general);
  const [grain, setGrain] = useState<Grain>("day");
  const [activeTime, setActiveTime] = useState<number | null>(null);
  const buckets = useMemo(() => aggregateDemand(data, grain), [data, grain]);
  const activeBucket = buckets.find((bucket) => bucket.time === activeTime);
  const has = (id: SeriesId) => enabled.includes(id);
  const prices = has("showcase") || has("seller") || has("competitor");
  const left = 68 + (has("orders") ? 52 : 0) + (has("stock") ? 52 : 0);
  const right = 8 + (prices ? 64 : 0) + (has("ads") ? 64 : 0);
  const start = buckets[0]?.start ?? 0, end = buckets[buckets.length - 1]?.end ?? 1;
  function selectPreset(value: Preset) {
    setPreset(value);
    if (value !== "custom") setEnabled(presets[value]);
    setActiveTime(null);
  }
  function toggle(id: SeriesId) {
    setEnabled((current) => current.includes(id) ? current.filter((s) => s !== id) : [...current, id]);
    setPreset("custom");
    setActiveTime(null);
  }
  return <section className="pc-panel dynamics-chart overflow-hidden" aria-label="График спроса">
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3">
      <Segmented label="Пресет графика" value={preset} onChange={selectPreset}
        options={[["general", "Общая"], ["prices", "Цены"], ["stock", "Остатки"], ["promotion", "Продвижение"], ["custom", "Свой"]]} />
      <Segmented label="Гранулярность графика" value={grain} onChange={(value) => { setGrain(value); setActiveTime(null); }}
        options={[["day", "Дни"], ["week", "Недели"], ["month", "Месяцы"]]} />
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2 px-4 pt-3 pb-2" role="group" aria-label="Показатели графика">
      {series.map((s) => <button key={s.id} aria-pressed={has(s.id)} onClick={() => toggle(s.id)}
        className={`flex items-center gap-1.5 text-[11px] transition-opacity ${has(s.id) ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)] opacity-50"}`}>
        <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: has(s.id) ? s.color : "transparent", border: `1px solid ${s.color}` }} />
        {s.label}
      </button>)}
    </div>
    {!enabled.length ? <div className="flex h-96 items-center justify-center text-sm text-[var(--muted-foreground)]">Выберите показатели в легенде</div> : <div className="relative">
      <div className="overflow-x-auto pb-3">
      <div className="relative" style={{ minWidth: Math.max(740, buckets.length * 14 + left + right) }}>
        <div className="h-[390px] px-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={buckets} margin={{ top: 26, bottom: 0, left: 68, right: 8 }} accessibilityLayer
              onMouseMove={(state) => {
                const time = state.activeLabel == null ? null : Number(state.activeLabel);
                setActiveTime(time !== null && Number.isFinite(time) ? time : null);
              }}
              onMouseLeave={() => setActiveTime(null)}>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.45} strokeDasharray="2 5" />
              <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow
                ticks={buckets.filter((_, i) => i % Math.max(1, Math.ceil(buckets.length / 7)) === 0).map((b) => b.time)}
                tickFormatter={(value) => demandDate(buckets.find((b) => b.time === value)?.start ?? value)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} height={30} />
              <YAxis yAxisId="orders" hide={!has("orders")} width={has("orders") ? 52 : 0} domain={[0, "auto"]} allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Заказы, шт", position: "top", fill: "var(--muted-foreground)", fontSize: 10 }} />
              <YAxis yAxisId="stock" hide={!has("stock")} width={has("stock") ? 52 : 0} domain={[0, "auto"]} allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Остаток, шт", position: "top", fill: "var(--muted-foreground)", fontSize: 10 }} />
              <YAxis yAxisId="price" orientation="right" hide={!prices} width={prices ? 64 : 0} domain={[0, "auto"]}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Цена, ₽", position: "top", fill: "var(--muted-foreground)", fontSize: 10 }} />
              <YAxis yAxisId="ads" orientation="right" hide={!has("ads")} width={has("ads") ? 64 : 0} domain={[0, "auto"]}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Реклама, ₽", position: "top", fill: "var(--muted-foreground)", fontSize: 10 }} />
              <Tooltip cursor={false} content={() => null} />
              {activeBucket && <ReferenceLine x={activeBucket.time} yAxisId="orders" stroke="var(--sub)" strokeDasharray="3 3" />}
              {has("orders") && <Bar dataKey="orders" yAxisId="orders" fill="var(--d-orders)" fillOpacity={0.58}
                barSize={Math.max(2, Math.min(16, 360 / buckets.length))} radius={[2, 2, 0, 0]} isAnimationActive={false} />}
              {!has("orders") && !prices && !has("stock") && !has("ads") &&
                <Line dataKey="orders" yAxisId="orders" stroke="transparent" dot={false} activeDot={false} isAnimationActive={false} />}
              {series.filter((s) => has(s.id) && ["showcase", "seller", "competitor", "stock", "ads"].includes(s.id)).map((s) =>
                <Line key={s.id} dataKey={s.id} yAxisId={s.id === "stock" ? "stock" : s.id === "ads" ? "ads" : "price"}
                  type={s.id === "stock" ? "stepAfter" : "linear"} stroke={s.color} strokeWidth={2}
                  strokeDasharray={s.id === "competitor" ? "5 4" : undefined} dot={buckets.length <= 3 ? { r: 3 } : false}
                  activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />)}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        {(has("oos") || has("advertising")) && <DemandStateMatrix
          buckets={buckets} start={start} end={end} left={left} right={right}
          showStock={has("oos")} showAds={has("advertising")}
          activeTime={activeBucket?.time ?? null} onHover={setActiveTime} />}
      </div>
      </div>
      {activeBucket && <div className="pointer-events-none absolute right-4 top-10 z-20">
        <DemandTooltip bucket={activeBucket} enabled={enabled} />
      </div>}
    </div>}
  </section>;
}
