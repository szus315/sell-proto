"use client";

import { memo } from "react";
import { bucketLabel, type DemandBucket } from "../lib/product-dynamics";

type Props = {
  buckets: DemandBucket[];
  start: number;
  end: number;
  left: number;
  right: number;
  showStock: boolean;
  showAds: boolean;
  activeTime: number | null;
  onHover: (time: number | null) => void;
};

const StateCell = memo(function StateCell({ bucket, stock, start, end, active, onHover }: {
  bucket: DemandBucket; stock: boolean; start: number; end: number; active: boolean;
  onHover: (time: number | null) => void;
}) {
  const parts = stock ? [
    { days: bucket.inStock, color: "var(--d-stock)", label: "в наличии" },
    { days: bucket.outStock, color: "var(--error)", label: "без остатка" },
    { days: bucket.unknownStock, color: "var(--muted-foreground)", label: "нет данных" },
  ] : [
    { days: bucket.adDays, color: "var(--d-ads)", label: "участвует" },
    { days: bucket.days - bucket.adDays - bucket.unknownAds, color: "var(--muted)", label: "не участвует" },
    { days: bucket.unknownAds, color: "var(--muted-foreground)", label: "нет данных" },
  ];
  const description = parts.filter((part) => part.days > 0).map((part) => `${part.label}: ${part.days} дн`).join(", ");
  return <button
    className="absolute top-0 flex h-4 w-3.5 -translate-x-1/2 items-center justify-center rounded-[2px] focus-visible:outline-1 focus-visible:outline-[var(--foreground)]"
    style={{ left: `${(bucket.time - start) / (end - start) * 100}%` }}
    aria-label={`${stock ? "Наличие" : "Реклама"}, ${bucketLabel(bucket)}: ${description}`}
    onMouseEnter={() => onHover(bucket.time)} onMouseLeave={() => onHover(null)}
    onFocus={() => onHover(bucket.time)} onBlur={() => onHover(null)}>
    <span className="flex h-2.5 w-2.5 overflow-hidden rounded-[2px]"
      style={{ outline: active ? "1px solid var(--foreground)" : undefined, outlineOffset: 2 }}>
      {parts.filter((part) => part.days > 0).map((part) => <span key={part.label} className="h-full"
        style={{ width: `${part.days / bucket.days * 100}%`, background: part.color }} />)}
    </span>
  </button>;
});

export const DemandStateMatrix = memo(function DemandStateMatrix({ buckets, start, end, left, right, showStock, showAds, activeTime, onHover }: Props) {
  const rows = [
    { id: "stock", label: "Наличие", visible: showStock },
    { id: "ads", label: "Реклама", visible: showAds },
  ];
  return <div className="mt-1 flex flex-col gap-1" style={{ marginLeft: left, marginRight: right }}>
    {rows.filter((row) => row.visible).map((row) => <div key={row.id} className="relative h-4" role="group" aria-label={row.label}>
      <span className="absolute top-0 text-[10px] leading-4 text-[var(--muted-foreground)]" style={{ left: 12 - left }}>{row.label}</span>
      {buckets.map((bucket) => <StateCell key={bucket.start} bucket={bucket} stock={row.id === "stock"}
        start={start} end={end} active={activeTime === bucket.time} onHover={onHover} />)}
    </div>)}
  </div>;
});
