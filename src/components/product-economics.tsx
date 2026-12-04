"use client";

import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import type { Product } from "../../lib/products";
import { Segmented } from "../../components/products-ui";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { type ProductPeriod, productPeriodLabel } from "./product-period";
import { economics, previousPeriod, totals, amountLabel, ratioLabel, type Method } from "../lib/product-economics";
import { ProductUnitEconomics } from "./product-unit-economics";

const storageKey = "sellcenter.products.economics.method";
let lastMethod: Method = { mode: "actual", basis: "sale" };
const help = {
  revenue: "Стоимость проданных товаров после скидок продавца и возвратов, до удержания расходов площадки.",
  profit: "Выручка минус себестоимость и все применимые расходы, включая рекламу ровно один раз. Налоги не учитываются. Если часть расходов неизвестна, прибыль не определена.",
  margin: "Прибыль / выручка × 100%. Если выручка равна нулю или прибыль неизвестна, показатель не определён.",
  sold: "Количество проданных единиц за вычетом возвратов. Используется для расчёта на единицу.",
  roi: "Прибыль / себестоимость × 100%. При неизвестной или нулевой себестоимости показатель не определён.",
  ads: "Расходы на оплату за клик и оплату за заказ. Не включены в прочие расходы и вычитаются из прибыли только один раз.",
};

function comparison(now: number | null, prev: number | null, ratio: boolean) {
  if (now === null || prev === null) return "Нет данных для сравнения";
  if (ratio) return `${now - prev > 0 ? "+" : ""}${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(now - prev)} п.п.`;
  if (prev === 0) return now === 0 ? "Без изменений" : "База сравнения — 0";
  const delta = (now - prev) / Math.abs(prev) * 100;
  return `${delta > 0 ? "+" : ""}${ratioLabel(delta)}`;
}

export function ProductEconomics({ p, period }: { p: Product; period: ProductPeriod }) {
  const [method, setMethod] = useState<Method | null>(null);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (stored && ["actual", "forecast"].includes(stored.mode) && ["order", "sale"].includes(stored.basis)) {
        lastMethod = { mode: stored.mode, basis: stored.basis };
      }
    } catch { /* Use the last in-memory selection if browser storage is unavailable. */ }
    setMethod(lastMethod);
  }, []);
  function select(next: Method) {
    lastMethod = next;
    setMethod(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Selection remains available for this session. */ }
  }
  if (!method) return <div className="py-4 text-xs text-[var(--muted-foreground)]" role="status">Загрузка экономики…</div>;
  const previousRange = previousPeriod(period);
  const current = economics(p, period, method), previous = economics(p, previousRange, method);
  const result = totals(current), before = totals(previous);
  const metrics = [
    { id: "revenue", label: "Выручка", now: current.revenue, prev: previous.revenue, kind: "money" },
    { id: "profit", label: "Прибыль", now: result.profit, prev: before.profit, kind: "money" },
    { id: "margin", label: "Маржа", now: result.margin, prev: before.margin, kind: "ratio" },
    { id: "sold", label: "Продано", now: current.sold, prev: previous.sold, kind: "count" },
    { id: "roi", label: "ROI", now: result.roi, prev: before.roi, kind: "ratio" },
    { id: "ads", label: "Реклама", now: current.costs.ads.amount, prev: previous.costs.ads.amount, kind: "money" },
  ] as const;
  function format(value: number | null, kind: string) {
    return kind === "money" ? amountLabel(value) : kind === "ratio" ? ratioLabel(value) : value === null ? "—" : new Intl.NumberFormat("ru-RU").format(value) + " шт";
  }
  const missing = current.costs.cost.amount === null ? "Себестоимость неизвестна" : !result.complete ? "Часть расходов неизвестна" : null;
  return (
    <TooltipProvider>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented label="Метод расчёта экономики" value={method.mode}
              onChange={(mode) => select({ ...method, mode })}
              options={[["actual", "Фактическая"], ["forecast", "Прогнозируемая"]]} />
            <Segmented label="Дата учёта" value={method.basis}
              onChange={(basis) => select({ ...method, basis })}
              options={[["order", "По дате заказа"], ["sale", "По дате продажи"]]} />
            <Tooltip>
              <TooltipTrigger aria-label="Методология расчёта" className="text-[var(--muted-foreground)]"><Info size={14} /></TooltipTrigger>
              <TooltipContent className="block">
                Фактическая — зарегистрированные продажи и расходы. Прогнозируемая — модель ожидаемых продаж и расходов по тарифам; неизвестная закупочная стоимость не оценивается.
                <div className="mt-1">По дате заказа — операции относятся к дате оформления заказа; по дате продажи — к дате реализации. В демо между ними два дня.</div>
                <div className="mt-1">Сравнение с предыдущим равным по длительности периодом: {productPeriodLabel(previousRange)}.</div>
              </TooltipContent>
            </Tooltip>
          </div>
          <span className="text-[10px] text-[var(--muted-foreground)]">Демо-данные · без налогов</span>
        </div>
        <section aria-label="Ключевые показатели экономики" className="pc-panel grid grid-cols-2 overflow-hidden md:grid-cols-3 xl:grid-cols-6">
          {metrics.map((metric) => {
            const change = metric.now === null || metric.prev === null ? null : metric.now - metric.prev;
            const good = change !== null && (metric.id === "ads" ? change < 0 : change > 0);
            const bad = change !== null && (metric.id === "ads" ? change > 0 : change < 0);
            return <div key={metric.id} className="min-w-0 border-r border-[var(--line)] px-4 py-3 last:border-r-0">
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-1.5 text-xs text-[var(--sub)]" aria-label={`${metric.label}: методика расчёта`}>
                  {metric.label}<Info size={11} />
                </TooltipTrigger>
                <TooltipContent className="block">{help[metric.id]}</TooltipContent>
              </Tooltip>
              <div className={`mt-2 text-xl font-semibold tracking-tight ${metric.now !== null && metric.now < 0 ? "text-[var(--error)]" : ""}`}>{format(metric.now, metric.kind)}</div>
              <Tooltip>
                <TooltipTrigger className={`mt-1 text-[10px] ${good ? "text-[var(--success)]" : bad ? "text-[var(--error)]" : "text-[var(--muted-foreground)]"}`}>
                  {comparison(metric.now, metric.prev, metric.kind === "ratio")}
                </TooltipTrigger>
                <TooltipContent className="block">
                  <div>Предыдущий период: {productPeriodLabel(previousRange)}</div>
                  <div>{metric.label}: {format(metric.prev, metric.kind)}</div>
                </TooltipContent>
              </Tooltip>
              <div className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">Ранее: {format(metric.prev, metric.kind)}</div>
            </div>;
          })}
        </section>
        {missing && <div className="text-xs text-[var(--warning)]" role="status">{missing} · прибыль, маржа и ROI не определены</div>}
        <ProductUnitEconomics current={current} previous={previous} />
      </div>
    </TooltipProvider>
  );
}
