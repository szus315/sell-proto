"use client";

import { useMemo } from "react";
import { Info, Sparkles } from "lucide-react";
import { CRITICAL_STOCK_DAYS, LOW_STOCK_DAYS, PERIOD_END, type Product } from "../../lib/products";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../components/ui/tooltip";
import { useEconomicsMethod } from "../hooks/use-economics-method";
import { amountLabel, economics, previousPeriod, ratioLabel, totals, type Method } from "../lib/product-economics";
import { demandDate, demandHistory, demandKpis, demandNumber } from "../lib/product-dynamics";
import { competitorData } from "../lib/product-competitors";
import { searchDataset } from "../lib/search-positions";
import { promotionData } from "../lib/product-promotion";
import { type ProductPeriod, productPeriodLabel } from "./product-period";
import { OverviewDemand } from "./overview-demand";
import { OverviewEconomics } from "./overview-economics";
import { OverviewCompetitors, OverviewPromotion, OverviewSearch } from "./overview-context";
import { overviewChange, overviewChangeColor } from "./overview-widget";

export type OverviewDestination = "economics" | "dynamics" | "comparison" | "search" | "promotion";
type Props = { product: Product; period: ProductPeriod; navigate: (destination: OverviewDestination) => void };

export function ProductOverview(props: Props) {
  const [method] = useEconomicsMethod();
  if (!method) return <div className="py-4 text-xs text-muted-foreground" role="status">Загрузка обзора…</div>;
  return <OverviewContent {...props} method={method} />;
}

function OverviewContent({ product: p, period, navigate, method }: Props & { method: Method }) {
  const data = useMemo(() => {
    const prior = previousPeriod(period);
    const finance = economics(p, period, method), beforeFinance = economics(p, prior, method);
    const days = demandHistory(p, period), demand = demandKpis(days), beforeDemand = demandKpis(demandHistory(p, prior));
    const competitors = competitorData(p, period);
    return { prior, finance, beforeFinance, result: totals(finance), beforeResult: totals(beforeFinance), days, demand, beforeDemand, competitors,
      search: searchDataset(p, [competitors.rivals[0]], period), promotion: promotionData(p, period) };
  }, [p, period.start, period.end, method.mode, method.basis]);
  const own = data.competitors.rivals[0];
  const hasRivals = data.competitors.rivals.length > 1;
  const share = hasRivals && data.competitors.total && own.sales !== null ? own.sales / data.competitors.total * 100 : null;
  const previousShare = hasRivals && data.competitors.previousTotal && own.previous !== null ? own.previous / data.competitors.previousTotal * 100 : null;
  const pace = data.demand.availablePace;
  const coverage = p.stock === null ? null : p.stock === 0 ? 0 : pace === null || pace <= 0 ? null : p.stock / pace;
  const stockColor = p.stock === 0 || coverage !== null && coverage < CRITICAL_STOCK_DAYS ? "text-[var(--error)]" : coverage !== null && coverage < LOW_STOCK_DAYS ? "text-[var(--warning)]" : "";
  const financialMode = `${method.mode === "actual" ? "Фактическая" : "Прогнозируемая"} · ${method.basis === "sale" ? "по дате продажи" : "по дате заказа"}`;
  const metrics = [
    { label: "Выручка", now: data.finance.revenue, before: data.beforeFinance.revenue, kind: "money", help: `Выручка после скидок продавца и возвратов, до расходов площадки. ${financialMode}.` },
    { label: "Прибыль", now: data.result.profit, before: data.beforeResult.profit, kind: "money", help: `Выручка минус себестоимость и все расходы, реклама учитывается один раз. Без налогов. При неизвестных расходах не определяется. ${financialMode}.` },
    { label: "ROI", now: data.result.roi, before: data.beforeResult.roi, kind: "ratio", help: `Прибыль / себестоимость реализованных товаров × 100%. При нулевой или неизвестной себестоимости не определяется. ${financialMode}.` },
    { label: "Заказано", now: data.demand.orders, before: data.beforeDemand.orders, kind: "count", help: "Заказанные единицы по дате оформления, включая дни отсутствия остатка. Источник и методология раздела «Динамика», не количество фактических продаж." },
    { label: "Остаток", now: p.stock, before: null, kind: "stock", help: "Последний снимок остатков, не значение на конец выбранного периода. Обеспеченность = текущий остаток / темп заказов при наличии за выбранный период из раздела «Динамика». При покрытии истории остатков менее 90%, отсутствии дней наличия или нулевом темпе оценка не определяется; подтверждённый нулевой остаток означает 0 дней. Менее 14 дней — предупреждение, менее 7 дней и нулевой остаток — критический уровень. Это оценка по выбранному историческому темпу, а не исторический остаток." },
    { label: "Доля среди конкурентов", now: share, before: previousShare, kind: "ratio", help: "Оценочные продажи нашего товара / оценочные продажи всей отслеживаемой выборки прямых конкурентов, включая наш товар. Сопоставимые данные всех товаров. Это не доля всего рынка Ozon. Без конкурентов или при неполных продажах не определяется." },
  ];
  const format = (n: number | null, kind: string) => kind === "money" ? amountLabel(n) : kind === "ratio" ? ratioLabel(n) : n === null ? "—" : `${demandNumber(n, 0)} шт`;
  return <TooltipProvider><div className="flex min-w-0 flex-col gap-3">
    <section className="pc-panel grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6" aria-label="Обзор: ключевые показатели товара">
      {metrics.map(m => <div key={m.label} className="min-w-0 border-r border-[var(--line)] px-4 py-3 last:border-r-0">
        <Tooltip><TooltipTrigger className="flex items-center gap-1 text-left text-xs text-[var(--sub)]">{m.label}<Info size={11} className="shrink-0" /></TooltipTrigger><TooltipContent>{m.help}</TooltipContent></Tooltip>
        <div className={`mt-2 text-xl font-semibold tracking-tight ${m.kind === "stock" ? stockColor : m.now !== null && m.now < 0 ? "text-[var(--error)]" : m.label === "Прибыль" && m.now !== null && m.now > 0 ? "text-[var(--success)]" : ""}`}>{format(m.now, m.kind)}</div>
        {m.kind === "stock" ? <><div className={`mt-1 text-[10px] ${stockColor || "text-muted-foreground"}`}>{coverage === null ? "Обеспеченность неизвестна" : `≈ ${demandNumber(coverage, 0)} дн обеспеченности`}</div><div className="mt-0.5 text-[10px] text-muted-foreground">Снимок: {demandDate(Date.UTC(PERIOD_END.getFullYear(), PERIOD_END.getMonth(), PERIOD_END.getDate()))}</div></> : <>
          <Tooltip><TooltipTrigger className={`mt-1 text-[10px] ${["Выручка", "Прибыль", "ROI", "Заказано"].includes(m.label) ? overviewChangeColor(m.now, m.before, m.kind === "ratio") : "text-muted-foreground"}`}>{overviewChange(m.now, m.before, m.kind === "ratio")}</TooltipTrigger><TooltipContent>Предыдущий период: {productPeriodLabel(data.prior)}</TooltipContent></Tooltip>
          <div className="mt-0.5 text-[10px] text-muted-foreground">Ранее: {format(m.before, m.kind)}</div>
        </>}
      </div>)}
    </section>
    <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <OverviewDemand days={data.days} before={data.beforeDemand} open={() => navigate("dynamics")} />
      <OverviewEconomics data={data.finance} method={method} open={() => navigate("economics")} />
    </div>
    <div className="grid items-stretch gap-3 lg:grid-cols-3">
      <OverviewCompetitors data={data.competitors} open={() => navigate("comparison")} />
      <OverviewSearch data={data.search} open={() => navigate("search")} />
      <OverviewPromotion data={data.promotion} open={() => navigate("promotion")} />
    </div>
    <section className="pc-panel flex flex-wrap items-center gap-3 px-3 py-2.5" aria-label="AI-анализ товара — в разработке">
      <Sparkles size={17} className="shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><h2 className="text-xs font-medium">AI-анализ товара</h2><p className="mt-0.5 text-[11px] text-muted-foreground">Выявление проблем и значимых изменений в показателях товара.</p></div><span className="text-[10px] text-muted-foreground">В разработке</span>
    </section>
  </div></TooltipProvider>;
}
