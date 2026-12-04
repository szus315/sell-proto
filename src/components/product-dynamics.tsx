"use client";

import { useMemo } from "react";
import { Info } from "lucide-react";
import type { Product } from "../../lib/products";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../components/ui/tooltip";
import { demandHistory, demandKpis, demandNumber } from "../lib/product-dynamics";
import { previousPeriod } from "../lib/product-economics";
import { type ProductPeriod, productPeriodLabel } from "./product-period";
import { DemandChart } from "./demand-chart";

const metrics = [
  { id: "orders", label: "Заказано", unit: "шт", help: "Зарегистрированные заказанные единицы по дате оформления заказа. Не подтверждённые реализации. Заказы в дни отсутствия остатков сохраняются." },
  { id: "pace", label: "Темп заказов", unit: "шт/дн", help: "Все заказанные единицы / число календарных дней выбранного периода, включая дни без остатка и с неизвестным наличием." },
  { id: "availablePace", label: "Темп при наличии", unit: "шт/дн", help: "Заказанные единицы в дни известного наличия / число таких дней. При покрытии истории остатков менее 90% или отсутствии дней наличия оценка не отображается." },
  { id: "availability", label: "Доступность", unit: "%", help: "Доля дней наличия среди дней с известным остатком. Рассчитывается только при покрытии истории не менее 90%. Неизвестные дни не считаются отсутствием товара." },
  { id: "price", label: "Средняя витринная цена", unit: "₽", help: "Среднее известных дневных наблюдений витринной цены. Не взвешивается по заказам; пропуски не заменяются нулём." },
  { id: "out", label: "Без остатка", unit: "дн", help: "Число дней с подтверждённым нулевым остатком. Дни с неизвестным наличием не включаются. При неполном покрытии показано только наблюдавшееся отсутствие, а не оценка за весь период." },
] as const;

export function ProductDynamics({ p, period }: { p: Product; period: ProductPeriod }) {
  const data = useMemo(() => demandHistory(p, period), [p, period.start, period.end]);
  const previousRange = previousPeriod(period);
  const before = useMemo(() => demandKpis(demandHistory(p, previousRange)), [p, previousRange.start, previousRange.end]);
  const current = useMemo(() => demandKpis(data), [data]);
  const format = (value: number | null, unit: string) => value === null ? "—" : `${demandNumber(value)}${unit === "%" ? "" : " "}${unit}`;
  return <TooltipProvider>
    <div className="flex flex-col gap-3">
      <section className="pc-panel grid grid-cols-2 overflow-hidden md:grid-cols-3 xl:grid-cols-6" aria-label="Показатели спроса">
        {metrics.map((metric) => {
          const now = current[metric.id], prev = before[metric.id];
          const delta = now === null || prev === null ? null : now - prev;
          const neutral = metric.id === "price";
          const good = delta !== null && (metric.id === "out" ? delta < 0 : delta > 0);
          const bad = delta !== null && (metric.id === "out" ? delta > 0 : delta < 0);
          let comparison = "Нет данных для сравнения";
          if (delta !== null && prev !== null) {
            if (metric.id === "availability" || metric.id === "out") comparison = `${delta > 0 ? "+" : ""}${demandNumber(delta)} ${metric.id === "availability" ? "п.п." : "дн"}`;
            else if (prev === 0) comparison = delta === 0 ? "Без изменений" : "База сравнения — 0";
            else comparison = `${delta > 0 ? "+" : ""}${demandNumber(delta / Math.abs(prev) * 100)}%`;
          }
          return <div key={metric.id} className="min-w-0 border-r border-[var(--line)] px-4 py-3 last:border-r-0">
            <Tooltip>
              <TooltipTrigger className="flex items-center gap-1.5 text-left text-xs text-[var(--sub)]" aria-label={`${metric.label}: методика расчёта`}>
                {metric.label}<Info size={11} className="shrink-0" />
              </TooltipTrigger>
              <TooltipContent className="block">
                {metric.help}
                {["availablePace", "availability", "out"].includes(metric.id) && <div className="mt-1">Покрытие остатков: {demandNumber(current.coverage * 100)}%. Неизвестно: {current.unknownDays} дн.</div>}
              </TooltipContent>
            </Tooltip>
            <div className="mt-2 text-xl font-semibold tracking-tight">{format(now, metric.unit)}</div>
            <Tooltip>
              <TooltipTrigger className={`mt-1 text-[10px] ${neutral ? "text-[var(--muted-foreground)]" : good ? "text-[var(--success)]" : bad ? "text-[var(--error)]" : "text-[var(--muted-foreground)]"}`}>
                {comparison}
              </TooltipTrigger>
              <TooltipContent className="block">
                <div>Предыдущий период: {productPeriodLabel(previousRange)}</div>
                <div>{metric.label}: {format(prev, metric.unit)}</div>
                <div>Покрытие остатков: {demandNumber(before.coverage * 100)}%</div>
              </TooltipContent>
            </Tooltip>
            <div className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">Ранее: {format(prev, metric.unit)}</div>
          </div>;
        })}
      </section>
      <div className="flex flex-wrap justify-between gap-2 text-[10px] text-[var(--muted-foreground)]">
        <span>По дате заказа · демо-данные</span>
        <span className={current.coverage < 0.9 ? "text-[var(--warning)]" : ""}>История остатков: {demandNumber(current.coverage * 100)}%{current.unknownDays ? ` · нет данных за ${current.unknownDays} дн` : ""}</span>
      </div>
      <DemandChart data={data} />
    </div>
  </TooltipProvider>;
}
