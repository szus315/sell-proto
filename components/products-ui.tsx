"use client";
import { count, coverDays, LOW_STOCK_DAYS, CRITICAL_STOCK_DAYS, type Product } from "@/lib/products";

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="pd-seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button
          key={v}
          aria-pressed={value === v}
          className={value === v ? "on" : ""}
          onClick={() => onChange(v)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Sparkline({ data, up }: { data: number[]; up: boolean }) {
  const w = 64,
    h = 20,
    max = Math.max(1, ...data),
    step = w / (data.length - 1),
    points = data.map((v, i) => `${(i * step).toFixed(1)},${(h - 1 - (v / max) * (h - 2)).toFixed(1)}`).join(" ");
  return (
    <svg
      className={"pd-spark " + (up ? "pd-up" : "pd-down")}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
    >
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function StockValue({ p }: { p: Product }) {
  if (p.stock === null)
    return (
      <span className="pc-muted" title="Остаток не получен из Seller API">
        н/д
      </span>
    );
  if (p.stock === 0)
    return (
      <span className="pd-stack">
        <span className="pd-down">0</span>
        <small>нет {p.outOfStockDays} дн</small>
      </span>
    );
  const days = coverDays(p) ?? Infinity;
  if (days < LOW_STOCK_DAYS) {
    const label = new Intl.NumberFormat("ru-RU", {
      style: "unit", unit: "day", unitDisplay: "long",
    }).format(Math.max(1, Math.floor(days)));
    return (
      <span className="pd-stack">
        <span className={days < CRITICAL_STOCK_DAYS ? "pd-down" : "text-[var(--warning)]"}>
          {count(p.stock)}
        </span>
        <small>≈ {label}</small>
      </span>
    );
  }
  return <>{count(p.stock)}</>;
}

export function ProductId({ p, link = true }: { p: Product; link?: boolean }) {
  return (
    <span className="pc-id pd-id">
      <img alt="" src={p.img || "/placeholder.svg"} />
      <span>
        {link ? (
          <a
            href={"#products/" + p.id}
            className="pd-name"
            onClick={(e) => e.stopPropagation()}
          >
            {p.name}
          </a>
        ) : (
          <b>{p.name}</b>
        )}
        <small>SKU {p.sku}</small>
      </span>
    </span>
  );
}
