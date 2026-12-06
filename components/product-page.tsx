"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  LayoutDashboard,
  Wallet,
  TrendingUp,
  Users,
  Megaphone,
  Sparkles,
} from "lucide-react";
import { ozonUrl, type Product } from "@/lib/products";
import { ProductPeriodPicker, defaultProductPeriod } from "../src/components/product-period";
import { ProductEconomics } from "../src/components/product-economics";
import { ProductDynamics } from "../src/components/product-dynamics";
import { ProductCompetitors } from "../src/components/product-competitors";
import { ProductPromotion } from "../src/components/product-promotion";
import { ProductOverview, type OverviewDestination } from "../src/components/product-overview";

const sections = [
  ["Обзор", LayoutDashboard],
  ["Экономика", Wallet],
  ["Динамика", TrendingUp],
  ["Конкуренты", Users],
  ["Продвижение", Megaphone],
  ["AI-анализ", Sparkles],
] as const;

export function ProductPage({ p }: { p: Product }) {
  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState(defaultProductPeriod),
    [title] = sections[tab];
  const [competitorView, setCompetitorView] = useState<"comparison" | "search">("comparison");
  function navigateOverview(destination: OverviewDestination) {
    if (destination === "comparison" || destination === "search") {
      setCompetitorView(destination);
      setTab(3);
    } else setTab(destination === "economics" ? 1 : destination === "dynamics" ? 2 : 4);
  }
  return (
    <div className="pc pd">
      <a href="#products" className="pd-back">
        <ArrowLeft size={14} />
        Товары
      </a>
      <div className="pd-head">
        <img alt={p.name} src={p.img || "/placeholder.svg"} />
        <div className="pd-head-text">
          <h1 className="text-balance">{p.name}</h1>
          <div className="pd-codes">
            <span>
              SKU <b>{p.sku}</b>
            </span>
            <span>
              Артикул <b>{p.article}</b>
            </span>
          </div>
        </div>
        <div className="pd-head-actions">
          <a className="pc-btn" href={ozonUrl(p)} target="_blank" rel="noreferrer">
            <ExternalLink size={14} />
            Открыть в кабинете Ozon
          </a>
          <ProductPeriodPicker value={period} onChange={setPeriod} />
        </div>
      </div>
      <nav className="pc-tabs" aria-label="Разделы товара">
        {sections.map(([s, Icon], i) => (
          <button
            key={s}
            aria-pressed={tab === i}
            className={tab === i ? "active" : ""}
            onClick={() => setTab(i)}
          >
            <Icon size={15} />
            {s}
          </button>
        ))}
      </nav>
      {tab === 0 ? (
        <ProductOverview product={p} period={period} navigate={navigateOverview} />
      ) : tab === 1 ? (
        <ProductEconomics p={p} period={period} />
      ) : tab === 2 ? (
        <ProductDynamics p={p} period={period} />
      ) : tab === 3 ? (
        <ProductCompetitors p={p} period={period} initialView={competitorView} />
      ) : tab === 4 ? (
        <ProductPromotion key={p.id} p={p} period={period} />
      ) : (
        <section className="pd-placeholder" aria-label={title}>
          <b>{title}</b>
          <span>Раздел будет спроектирован в следующей итерации</span>
        </section>
      )}
    </div>
  );
}
