"use client";
import { useState } from "react";
import {
  lowStock,
  coverDays,
  count,
  money,
  LOW_STOCK_DAYS,
  CRITICAL_STOCK_DAYS,
  type Product,
} from "@/lib/products";
import { Segmented } from "./products-ui";

export function LowStockCard({ list }: { list: Product[] }) {
  const items = lowStock(list);
  return (
    <section className="pc-panel pd-card" aria-labelledby="pd-low-title">
      <div className="pd-card-head">
        <h2 id="pd-low-title">Заканчиваются остатки</h2>
        <span className="pc-count">{items.length}</span>
      </div>
      <p className="pd-card-note">Запас менее {LOW_STOCK_DAYS} дней и недавно закончившиеся</p>
      {items.length ? (
        <ul className="pd-low">
          {items.map((p) => {
            const days = coverDays(p) ?? 0,
              out = p.stock === 0;
            return (
              <li key={p.id}>
                <a href={"#products/" + p.id}>
                  <img alt="" src={p.img || "/placeholder.svg"} />
                  <span className="pd-low-name">
                    <b>{p.name}</b>
                    <small>{out ? "Нет в наличии" : `${count(p.stock ?? 0)} шт`}</small>
                  </span>
                  <span className={"pd-days " + (out ? "out" : days < CRITICAL_STOCK_DAYS ? "urgent" : "")}>
                    {out ? `${p.outOfStockDays} дн без остатка` : `≈ ${Math.max(1, Math.floor(days))} дн`}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="pc-empty">Запасов достаточно</div>
      )}
    </section>
  );
}

type Metric = "sales" | "revenue";

export function TopCard({ list }: { list: Product[] }) {
  const [metric, setMetric] = useState<Metric>("sales"),
    top = [...list].sort((a, b) => b[metric] - a[metric]).slice(0, 5),
    max = top[0]?.[metric] || 1;
  return (
    <section className="pc-panel pd-card" aria-labelledby="pd-top-title">
      <div className="pd-card-head">
        <h2 id="pd-top-title">Топ-5 товаров</h2>
        <Segmented
          label="Показатель"
          value={metric}
          onChange={setMetric}
          options={[
            ["sales", "Продажи"],
            ["revenue", "Выручка"],
          ]}
        />
      </div>
      <p className="pd-card-note">Последние 28 дней</p>
      <ol className="pd-top">
        {top.map((p) => (
          <li key={p.id}>
            <a href={"#products/" + p.id}>
              <span className="pd-top-label">
                <span>{p.name}</span>
                <b>{metric === "sales" ? `${count(p.sales)} шт` : money(p.revenue)}</b>
              </span>
              <span className="pd-bar" aria-hidden="true">
                <i style={{ width: `${(p[metric] / max) * 100}%` }} />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
