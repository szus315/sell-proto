"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Info, Megaphone } from "lucide-react";
import type { Product } from "../../lib/products";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../components/ui/tooltip";
import { previousPeriod } from "../lib/product-economics";
import { demandNumber } from "../lib/product-dynamics";
import { promotionData, promotionTotals } from "../lib/product-promotion";
import { type ProductPeriod, productPeriodLabel } from "./product-period";
import { PromotionCharts } from "./promotion-charts";
import "./product-promotion.css";

const metrics = [
  { id: "spend", label: "Расходы на рекламу", unit: " ₽", percent: false, help: "Сумма расходов всех кампаний товара. Рост расходов сам по себе не означает улучшения или ухудшения эффективности." },
  { id: "adOrders", label: "Заказы с рекламы", unit: " шт", percent: false, help: "Атрибутированные рекламе заказанные единицы по дате заказа, без дублирования между кампаниями. Это не фактические продажи." },
  { id: "drr", label: "ДРР", unit: "%", percent: true, help: "Расходы на рекламу / выручка от атрибутированных рекламе заказов × 100%. При нулевой или неизвестной рекламной выручке не определяется." },
  { id: "totalDrr", label: "Общая ДРР", unit: "%", percent: true, help: "Расходы на рекламу / общая выручка заказов товара × 100%. Одинаковая база выручки и период по дате заказа, не выручка от фактических продаж." },
  { id: "share", label: "Доля рекламных заказов", unit: "%", percent: true, help: "Атрибутированные заказанные единицы / все заказанные единицы товара × 100%, только при сопоставимой атрибуции. Остальные заказы не называются органическими. Изменение доли само по себе нейтрально." },
] as const;
const format = (n: number | null, unit: string) => n === null ? "—" : demandNumber(n) + unit;

export function ProductPromotion({ p, period }: { p: Product; period: ProductPeriod }) {
  const data = useMemo(() => promotionData(p, period), [p, period.start, period.end]);
  const prior = previousPeriod(period);
  const current = useMemo(() => promotionTotals(data.days), [data]);
  const before = useMemo(() => promotionTotals(promotionData(p, prior).days), [p, prior.start, prior.end]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = data.campaigns.find(c => c.id === selectedId) ?? null;
  const workspace = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(600);
  useLayoutEffect(() => {
    const element = workspace.current;
    if (!element) return;
    const measure = () => setHeight(Math.max(500, Math.floor(window.innerHeight - element.getBoundingClientRect().top - 16)));
    measure(); const observer = new ResizeObserver(measure); observer.observe(element.closest(".pd") ?? element);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const missing = data.days.filter(d => d.spend === null || d.adOrders === null).length;
  const noAdvertising = data.days.length > 0 && data.days.every(d => d.participation === false && d.spend === 0 && d.adOrders === 0);
  return <TooltipProvider><div className="flex min-w-0 flex-col gap-3">
    <section className="pc-panel grid grid-cols-2 overflow-hidden md:grid-cols-3 xl:grid-cols-5" aria-label="Показатели продвижения товара">
      {metrics.map(metric => {
        const now = current[metric.id], prev = before[metric.id];
        const delta = now === null || prev === null ? null : now - prev;
        let comparison = "Нет данных для сравнения";
        if (delta !== null && prev !== null) comparison = metric.percent ? `${delta > 0 ? "+" : ""}${demandNumber(delta)} п.п.` : prev === 0 ? delta === 0 ? "Без изменений" : "База сравнения — 0" : `${delta > 0 ? "+" : ""}${demandNumber(delta / Math.abs(prev) * 100)}%`;
        return <div key={metric.id} className="min-w-0 border-r border-[var(--line)] px-4 py-3 last:border-r-0">
          <Tooltip><TooltipTrigger className="flex items-center gap-1.5 text-left text-xs text-[var(--sub)]" aria-label={`${metric.label}: методика`} >{metric.label}<Info size={11} className="shrink-0" /></TooltipTrigger><TooltipContent className="block">{metric.help}<p className="mt-1">Неполные суммы не выдаются за итог периода. Пропуски не заменяются нулём. KPI всегда относятся ко всем кампаниям.</p></TooltipContent></Tooltip>
          <div className="mt-2 text-xl font-semibold tracking-tight">{format(now, metric.unit)}</div>
          <Tooltip><TooltipTrigger className="mt-1 text-[10px] text-muted-foreground">{comparison}</TooltipTrigger><TooltipContent>Предыдущий период: {productPeriodLabel(prior)}</TooltipContent></Tooltip>
          <div className="mt-0.5 text-[10px] text-muted-foreground">Ранее: {format(prev, metric.unit)}</div>
        </div>;
      })}
    </section>
    {missing > 0 && <p className="text-[10px] text-[var(--warning)]" role="status">Неполная рекламная статистика: {missing} дн. Итоги, для которых недостаточно данных, не рассчитаны.</p>}
    <div ref={workspace} className="pc-panel grid min-w-0 grid-cols-[minmax(0,3fr)_minmax(230px,1fr)] overflow-hidden max-md:grid-cols-1" style={{ height }}>
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="shrink-0 border-b border-[var(--line)] px-3 py-2 text-xs"><b className="font-medium">{selected?.name ?? "Все кампании"}</b>{selected && <span className="ml-2 text-[10px] text-muted-foreground">Детализация кампании · KPI остаются общими</span>}</div>
        {noAdvertising ? <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center"><Megaphone size={24} className="text-muted-foreground" /><b className="text-sm font-medium">Товар не участвовал в рекламе</b><p className="max-w-sm text-xs text-muted-foreground">За выбранный период рекламных расходов и атрибутированных заказов нет. Общая ДРР и доля рекламных заказов равны нулю при известной ненулевой базе. ДРР не определяется без рекламной выручки.</p></div> : <div className="min-h-0 flex-1"><PromotionCharts days={selected?.days ?? data.days} campaign={selected !== null} /></div>}
      </div>
      <aside className="flex min-h-0 flex-col border-l border-[var(--line)] max-md:border-l-0 max-md:border-t" aria-label="Рекламные кампании">
        <div className="shrink-0 border-b border-[var(--line)] px-3 py-2 text-xs font-medium">Кампании · {data.campaigns.length}</div>
        <div className="promotion-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <button onClick={() => setSelectedId(null)} aria-pressed={!selected} className={`w-full border-b border-[var(--line)] p-3 text-left ${!selected ? "bg-[var(--selected)]" : "hover:bg-[var(--elevated)]"}`}>
            <div className="mb-2 text-xs font-medium">Все кампании</div><CampaignNumbers spend={current.spend} orders={current.adOrders} drr={current.drr} />
          </button>
          {data.campaigns.map(campaign => {
            const totals = promotionTotals(campaign.days);
            return <div key={campaign.id} className={`border-b border-[var(--line)] ${selected?.id === campaign.id ? "bg-[var(--selected)]" : ""}`}>
              <button onClick={() => setSelectedId(campaign.id)} aria-pressed={selected?.id === campaign.id} className="w-full p-3 pb-2 text-left hover:bg-[var(--elevated)]">
                <div className="text-xs font-medium">{campaign.name}</div><div className="mb-2 mt-1 text-[10px] text-muted-foreground">{campaign.status}</div>
                <CampaignNumbers spend={totals.spend} orders={totals.adOrders} drr={totals.drr} />
              </button>
              <a className="mb-3 ml-3 inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-[var(--copper)]" href="https://performance.ozon.ru/" target="_blank" rel="noopener noreferrer" aria-label={`Открыть в Ozon: ${campaign.name}`} title="Открыть рекламный кабинет Ozon">Открыть в Ozon<ExternalLink size={11} /></a>
            </div>;
          })}
          {!data.campaigns.length && <p className="p-3 text-xs text-muted-foreground">В выбранном периоде кампаний нет.</p>}
        </div>
      </aside>
    </div>
  </div></TooltipProvider>;
}
function CampaignNumbers({ spend, orders, drr }: { spend: number | null; orders: number | null; drr: number | null }) {
  return <div className="grid grid-cols-3 gap-2 text-[10px] tabular-nums"><div><span className="block text-muted-foreground">Расходы</span><span>{format(spend, " ₽")}</span></div><div><span className="block text-muted-foreground">Заказы</span><span>{format(orders, " шт")}</span></div><div><span className="block text-muted-foreground">ДРР</span><span>{format(drr, "%")}</span></div></div>;
}
