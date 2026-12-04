"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Segmented } from "../../components/products-ui";
import { aggregateDemand, bucketLabel, demandNumber, type DemandBucket, type DemandDay, type Grain } from "../lib/product-dynamics";
import { DemandStateMatrix } from "./demand-state-matrix";
import { DemandChartArea, DEMAND_LEFT, DEMAND_RIGHT, type DemandSeries } from "./demand-chart-area";

const emptySeries: DemandSeries[] = [];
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
  const hoverFrame = useRef<number | null>(null);
  const pendingTime = useRef<number | null>(null);
  const onHover = useCallback((time: number | null) => {
    if (pendingTime.current === time) return;
    pendingTime.current = time;
    if (hoverFrame.current !== null) return;
    hoverFrame.current = requestAnimationFrame(() => {
      hoverFrame.current = null;
      setActiveTime(pendingTime.current);
    });
  }, []);
  const buckets = useMemo(() => aggregateDemand(data, grain), [data, grain]);
  useEffect(() => {
    pendingTime.current = null;
    setActiveTime(null);
    return () => {
      if (hoverFrame.current !== null) cancelAnimationFrame(hoverFrame.current);
      hoverFrame.current = null;
    };
  }, [buckets, enabled]);
  const bucketsByTime = useMemo(() => new Map(buckets.map((bucket) => [bucket.time, bucket])), [buckets]);
  const activeBucket = activeTime === null ? undefined : bucketsByTime.get(activeTime);
  const has = (id: SeriesId) => enabled.includes(id);
  const groups = useMemo(() => [
    { id: "prices", title: "Цены · ₽", ids: ["showcase", "seller", "competitor"], height: 210 },
    { id: "orders", title: "Заказы · шт", ids: ["orders"], height: 145 },
    { id: "stock", title: "Остатки · шт", ids: ["stock"], height: 145 },
    { id: "promotion", title: "Продвижение · ₽", ids: ["ads"], height: 145 },
  ].map((group) => ({
    ...group,
    series: series.filter((s): s is typeof series[number] & DemandSeries =>
      group.ids.includes(s.id) && enabled.includes(s.id)),
  })).filter((group) => group.series.length > 0), [enabled]);
  const left = DEMAND_LEFT;
  const right = DEMAND_RIGHT;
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
  return <section className="pc-panel dynamics-chart" aria-label="График спроса" style={{ overflow: "visible" }}>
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
        {groups.map((group, index) => <div key={group.id} className={index > 0 ? "border-t border-[var(--line)]" : ""}>
          <DemandChartArea buckets={buckets} series={group.series} title={group.title}
            priceScale={group.id === "prices"} height={group.height}
            showTimeAxis={index === groups.length - 1}
            activeTime={activeBucket?.time ?? null} onHover={onHover} />
        </div>)}
        {!groups.length && <DemandChartArea buckets={buckets} series={emptySeries} title="" height={8}
          showTimeAxis activeTime={activeBucket?.time ?? null} onHover={onHover} />}
        {(has("oos") || has("advertising")) && <DemandStateMatrix
          buckets={buckets} start={start} end={end} left={left} right={right}
          showStock={has("oos")} showAds={has("advertising")}
          activeTime={activeBucket?.time ?? null} onHover={onHover} />}
      </div>
      </div>
      {activeBucket && <div className="pointer-events-none absolute right-4 top-10 z-20">
        <DemandTooltip bucket={activeBucket} enabled={enabled} />
      </div>}
    </div>}
  </section>;
}
