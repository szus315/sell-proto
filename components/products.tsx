"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Boxes, CalendarDays } from "lucide-react";
import {
  products,
  growth,
  priceOf,
  isLongOutOfStock,
  money,
  count,
  percent,
  periodLabel,
  OOS_HIDE_AFTER,
  type PriceMode,
  type Product,
} from "@/lib/products";
import { SearchBox } from "./proc-ui";
import { Switch } from "./ui/switch";
import { Segmented, Sparkline, StockValue, ProductId } from "./products-ui";
import { LowStockCard, TopCard } from "./products-aside";
import { ProductPage } from "./product-page";
import "./procurement.css";
import "./products.css";

type SortKey = "price" | "stock" | "sales" | "growth" | "revenue" | "ads";

const columns: [SortKey, string][] = [
  ["price", "Цена"],
  ["stock", "Остаток, шт"],
  ["sales", "Продажи, шт"],
  ["growth", "Динамика"],
  ["revenue", "Выручка"],
  ["ads", "Реклама"],
];

const active = products.filter((p) => !p.archived);

export function Products({ sub }: { sub?: string }) {
  const product = active.find((p) => String(p.id) === sub);
  if (product) return <ProductPage key={product.id} p={product} />;
  return <ProductList />;
}

function value(p: Product, key: SortKey, mode: PriceMode) {
  if (key === "price") return priceOf(p, mode);
  if (key === "stock") return p.stock;
  if (key === "growth") return growth(p);
  return p[key];
}

function ProductList() {
  const [query, setQuery] = useState(""),
    [mode, setMode] = useState<PriceMode>("showcase"),
    [showOos, setShowOos] = useState(false),
    [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "revenue", desc: true });

  const hiddenCount = active.filter(isLongOutOfStock).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return active
      .filter((p) => showOos || !isLongOutOfStock(p))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.includes(q) ||
          p.article.toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const x = value(a, sort.key, mode),
          y = value(b, sort.key, mode);
        if (x === null && y === null) return 0;
        if (x === null) return 1;
        if (y === null) return -1;
        return sort.desc ? y - x : x - y;
      });
  }, [query, showOos, sort, mode]);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));
  }

  return (
    <div className="pc pd">
      <div className="pc-heading">
        <div className="pc-heading-text">
          <div className="pc-title-row">
            <span className="pc-module-icon">
              <Boxes size={20} />
            </span>
            <h1>Товары</h1>
          </div>
          <p>Ежедневный контроль ассортимента, продаж и остатков на Ozon.</p>
        </div>
        <span className="pd-period">
          <CalendarDays size={14} />
          28 закрытых дней
          <b>{periodLabel}</b>
        </span>
      </div>

      <div className="pd-layout">
        <section className="pc-panel pd-main" aria-label="Список товаров">
          <div className="pd-toolbar">
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Название, SKU или артикул"
            />
            <div className="pd-toolbar-end">
              <label className="pd-switch">
                <Switch size="sm" checked={showOos} onCheckedChange={setShowOos} />
                Нет в наличии {`> ${OOS_HIDE_AFTER}`} дн
                <span className="pc-count">{hiddenCount}</span>
              </label>
              <Segmented
                label="Тип цены"
                value={mode}
                onChange={setMode}
                options={[
                  ["showcase", "Витринная"],
                  ["seller", "Цена продавца"],
                ]}
              />
            </div>
          </div>

          <div className="pc-scroll">
            <table className="pc-grid pd-grid">
              <thead>
                <tr>
                  <th scope="col">Товар</th>
                  {columns.map(([key, label]) => {
                    const on = sort.key === key,
                      Icon = on ? (sort.desc ? ArrowDown : ArrowUp) : ArrowUpDown;
                    return (
                      <th
                        key={key}
                        scope="col"
                        className="pd-num"
                        aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"}
                      >
                        <button
                          className={"pd-sort " + (on ? "on" : "")}
                          onClick={() => toggleSort(key)}
                        >
                          {label}
                          <Icon size={12} />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const price = priceOf(p, mode),
                    g = growth(p);
                  return (
                    <tr
                      key={p.id}
                      className="pd-row"
                      onClick={() => (window.location.hash = "products/" + p.id)}
                    >
                      <td>
                        <ProductId p={p} />
                      </td>
                      <td className="pd-num">
                        {price === null ? <span className="pc-muted">—</span> : money(price)}
                      </td>
                      <td className="pd-num">
                        <StockValue p={p} />
                      </td>
                      <td className="pd-num">{count(p.sales)}</td>
                      <td className="pd-num">
                        <span className="pd-trend">
                          <Sparkline data={p.daily} up={(g ?? 0) >= 0} />
                          <span className={g === null ? "pc-muted" : g >= 0 ? "pd-up" : "pd-down"}>
                            {g === null ? "—" : percent(g)}
                          </span>
                        </span>
                      </td>
                      <td className="pd-num">{money(p.revenue)}</td>
                      <td className="pd-num">
                        {p.ads ? money(p.ads) : <span className="pc-muted">0 ₽</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && <div className="pc-empty">Товары не найдены</div>}
          </div>
          <div className="pd-foot">
            <small>
              {rows.length} из {active.length} товаров
              {!showOos && hiddenCount > 0 && ` · скрыто без остатка > ${OOS_HIDE_AFTER} дн: ${hiddenCount}`}
            </small>
            <small>
              {mode === "showcase"
                ? "Витринная — последняя известная цена покупателя на Ozon"
                : "Цена продавца — установленная цена из Seller API"}
            </small>
          </div>
        </section>

        <aside className="pd-aside">
          <LowStockCard list={active} />
          <TopCard list={active} />
        </aside>
      </div>
    </div>
  );
}
