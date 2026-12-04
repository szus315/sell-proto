"use client";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Wallet,
  TrendingUp,
  Users,
  Megaphone,
  Sparkles,
} from "lucide-react";
import { ozonUrl, type Product } from "@/lib/products";
import { Menu } from "./proc-ui";

const sections = [
  ["Обзор", LayoutDashboard],
  ["Экономика", Wallet],
  ["Динамика", TrendingUp],
  ["Конкуренты", Users],
  ["Продвижение", Megaphone],
  ["AI-анализ", Sparkles],
] as const;

const periods = [
  "Последние 7 дней",
  "Последние 28 дней",
  "Последние 90 дней",
  "Текущий месяц",
  "Прошлый месяц",
];

export function ProductPage({ p }: { p: Product }) {
  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState(periods[1]),
    [title] = sections[tab];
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
          <Menu
            label="Отчётный период"
            trigger={
              <>
                <CalendarDays size={14} />
                {period}
                <ChevronDown size={13} />
              </>
            }
            options={periods.map((s) => [s, () => setPeriod(s)])}
          />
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
      <section className="pd-placeholder" aria-label={title}>
        <b>{title}</b>
        <span>{period} · раздел будет спроектирован в следующей итерации</span>
      </section>
    </div>
  );
}
