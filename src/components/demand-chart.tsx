"use client";

import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented } from "../../components/products-ui";
import { aggregateDemand, bucketLabel, demandDate, demandIntervals, demandNumber, type DemandBucket, type DemandDay, type Grain } from "../lib/product-dynamics";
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
  return <div className="min-w-60 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3 text-xs text-[var(--foreground)] shadow-lg">
    <b>{bucketLabel(bucket)}</b>
    <div className="mt-2 flex flex-col gap-1.5">
      {series.filter((s) => enabled.includes(s.id) && s.id !== "oos" && s.id !== "advertising").map((s) => {
        const value = bucket[s.id as "orders" | "showcase" | "seller" | "competitor" | "stock" | "ads"];
        return <div key={s.id} className="flex justify-between gap-5">
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-sm" style={{ background: s.color }} />{s.label}</span>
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
  const [stripBucket, setStripBucket] = useState<DemandBucket | null>(null);
  const buckets = useMemo(() => aggregateDemand(data, grain), [data, grain]);
  const stockIntervals = useMemo(() => demandIntervals(data, "stock"), [data]);
  const adIntervals = useMemo(() => demandIntervals(data, "advertising"), [data]);
  const has = (id: SeriesId) => enabled.includes(id);
  const prices = has("showcase") || has("seller") || has("competitor");
  const left = 8 + (has("orders") ? 52 : 0) + (has("stock") ? 52 : 0);
  const right = 8 + (prices ? 64 : 0) + (has("ads") ? 64 : 0);
  const start = buckets[0]?.start ?? 0, end = buckets[buckets.length - 1]?.end ?? 1;
  const span = end - start;
  function selectPreset(value: Preset) {
    setPreset(value);
    if (value !== "custom") setEnabled(presets[value]);
    setStripBucket(null);
  }
  function toggle(id: SeriesId) {
    setEnabled((current) => current.includes(id) ? current.filter((s) => s !== id) : [...current, id]);
    setPreset("custom");
    setStripBucket(null);
  }
  return <section className="pc-panel dynamics-chart overflow-hidden" aria-label="График спроса">
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3">
      <Segmented label="Пресет графика" value={preset} onChange={selectPreset}
        options={[["general", "Общая"], ["prices", "Цены"], ["stock", "Остатки"], ["promotion", "Продвижение"], ["custom", "Свой"]]} />
      <Segmented label="Гранулярность графика" value={grain} onChange={(value) => { setGrain(value); setStripBucket(null); }}
        options={[["day", "Дни"], ["week", "Недели"], ["month", "Месяцы"]]} />
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2 px-4 pt-3 pb-2" role="group" aria-label="Показатели графика">
      {series.map((s) => <button key={s.id} aria-pressed={has(s.id)} onClick={() => toggle(s.id)}
        className={`flex items-center gap-1.5 text-[11px] transition-opacity ${has(s.id) ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)] opacity-50"}`}>
        <span className="h-1.5 w-3 rounded-sm" style={{ background: has(s.id) ? s.color : "transparent", border: `1px ${s.id === "competitor" ? "dashed" : "solid"} ${s.color}` }} />
        {s.label}
      </button>)}
    </div>
    {!enabled.length ? <div className="flex h-96 items-center justify-center text-sm text-[var(--muted-foreground)]">Выберите показатели в легенде</div> : <div className="overflow-x-auto pb-3">
      <div className="min-w-[740px]">
        <div className="h-[390px] px-0" onMouseEnter={() => setStripBucket(null)}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={buckets} margin={{ top: 26, bottom: 0, left: 8, right: 8 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
              <XAxis dataKey="time" type="number" scale="time" domain={[start, end]} allowDataOverflow
                ticks={buckets.filter((_, i) => i % Math.max(1, Math.ceil(buckets.length / 7)) === 0).map((b) => b.time)}
                tickFormatter={(value) => demandDate(buckets.find((b) => b.time === value)?.start ?? value)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} height={30} />
              <YAxis yAxisId="orders" hide={!has("orders")} width={has("orders") ? 52 : 0} domain={[0, "auto"]} allowDecimals={false}
                tick={{ fill: "var(--d-orders)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Заказы, шт", position: "top", fill: "var(--d-orders)", fontSize: 10 }} />
              <YAxis yAxisId="stock" hide={!has("stock")} width={has("stock") ? 52 : 0} domain={[0, "auto"]} allowDecimals={false}
                tick={{ fill: "var(--d-stock)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Остаток, шт", position: "top", fill: "var(--d-stock)", fontSize: 10 }} />
              <YAxis yAxisId="price" orientation="right" hide={!prices} width={prices ? 64 : 0} domain={[0, "auto"]}
                tick={{ fill: "var(--d-showcase)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Цена, ₽", position: "top", fill: "var(--d-showcase)", fontSize: 10 }} />
              <YAxis yAxisId="ads" orientation="right" hide={!has("ads")} width={has("ads") ? 64 : 0} domain={[0, "auto"]}
                tick={{ fill: "var(--d-ads)", fontSize: 10 }} axisLine={false} tickLine={false}
                label={{ value: "Реклама, ₽", position: "top", fill: "var(--d-ads)", fontSize: 10 }} />
              {has("oos") && stockIntervals.filter((interval) => interval.state === "on").map((interval) =>
                <ReferenceArea key={interval.start} yAxisId="orders" x1={interval.start} x2={interval.end} fill="var(--error)" fillOpacity={0.14} strokeOpacity={0} />)}
              <Tooltip cursor={{ stroke: "var(--sub)", strokeDasharray: "3 3" }}
                content={({ active, label }) => {
                  const bucket = buckets.find((b) => b.time === Number(label));
                  return active && bucket ? <DemandTooltip bucket={bucket} enabled={enabled} /> : null;
                }} />
              {has("orders") && <Bar dataKey="orders" yAxisId="orders" fill="var(--d-orders)" fillOpacity={0.78}
                barSize={Math.max(2, Math.min(24, 480 / buckets.length))} radius={[2, 2, 0, 0]} isAnimationActive={false} />}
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
        {has("advertising") && <div style={{ marginLeft: left, marginRight: right }} className="relative mt-2">
          <div className="mb-1 flex justify-between text-[10px] text-[var(--muted-foreground)]">
            <span>Участие в рекламе</span><span>Цвет — участвует · фон — нет · штриховка — нет данных</span>
          </div>
          <div className="relative h-4 overflow-hidden rounded bg-[var(--muted)]" aria-label="Интервалы участия в рекламе"
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const time = start + (event.clientX - rect.left) / rect.width * span;
              setStripBucket(buckets.find((b) => b.start <= time && b.end > time) ?? null);
            }} onMouseLeave={() => setStripBucket(null)}>
            {adIntervals.map((interval) => <div key={interval.start} className="absolute inset-y-0"
              style={{ left: `${(interval.start - start) / span * 100}%`, width: `${(interval.end - interval.start) / span * 100}%`,
                background: interval.state === "on" ? "var(--d-ads)" : interval.state === "unknown" ? "repeating-linear-gradient(135deg, transparent, transparent 3px, var(--sub) 3px, var(--sub) 4px)" : undefined,
                opacity: interval.state === "on" ? 0.75 : 0.5 }} />)}
          </div>
          {stripBucket && <div className="pointer-events-none absolute bottom-7 z-20" style={{ left: `${Math.min(60, (stripBucket.time - start) / span * 100)}%` }}>
            <DemandTooltip bucket={stripBucket} enabled={enabled} />
          </div>}
        </div>}
      </div>
    </div>}
  </section>;
}
