"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { competitorChange, competitorNumber, sortedRivals, type RivalDataset } from "../lib/product-competitors";
import { positionDetail, positionLabel, searchMetrics, type SearchDataset } from "../lib/search-positions";
import { promotionTotals, type PromotionData } from "../lib/product-promotion";
import { ratioLabel } from "../lib/product-economics";
import { OverviewWidget } from "./overview-widget";

export function OverviewCompetitors({ data, open }: { data: RivalDataset; open: () => void }) {
  const own = data.rivals[0];
  const deviation = competitorChange(own.price, data.median);
  return <OverviewWidget title="Конкуренты" open={open}><div className="p-3 text-xs">
    {data.rivals.length <= 1 ? <p className="py-4 text-muted-foreground">Прямые конкуренты не настроены. Место и доля в выборке не определены.</p> : <>
      <Tooltip><TooltipTrigger className="mb-3 text-left"><span className="text-[var(--sub)]">Место по продажам </span><b className="text-lg">{data.rank ?? "—"}</b><span className="text-muted-foreground"> / {data.rivals.length}</span></TooltipTrigger><TooltipContent>Оценочные продажи в отслеживаемой выборке, включая наш товар. Не место на всём Ozon.</TooltipContent></Tooltip>
      {data.total !== null && data.total > 0 ? <div className="mb-3 flex h-5 overflow-hidden rounded" aria-label="Распределение оценочных продаж">{sortedRivals(data.rivals).map(r => <Tooltip key={r.id}><TooltipTrigger className="h-full shrink-0" style={{ width: `${r.sales! / data.total! * 100}%`, background: r.color }} aria-label={`${r.own ? "Наш товар" : r.name}: ${competitorNumber(r.sales)} шт`} /><TooltipContent>{r.own ? "Наш товар" : r.name} · {competitorNumber(r.sales)} шт · {ratioLabel(r.sales! / data.total! * 100)}</TooltipContent></Tooltip>)}</div> : <p className="mb-3 text-[10px] text-muted-foreground">{data.total === 0 ? "Нет продаж за период" : "Неполные продажи — доли не определены"}</p>}
      <dl className="space-y-1.5 text-[11px]">
        <div className="flex justify-between gap-2"><dt className="text-[var(--sub)]">Наша витринная цена</dt><dd>{competitorNumber(own.price, " ₽")}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-[var(--sub)]">Медиана конкурентов</dt><dd>{competitorNumber(data.median, " ₽")}</dd></div>
        <div className="flex justify-between gap-2"><Tooltip><TooltipTrigger className="text-[var(--sub)]">Отклонение от медианы</TooltipTrigger><TooltipContent>Наша последняя известная витринная цена / медиана последних известных витринных цен прямых конкурентов − 1. Наш товар не входит в медиану.</TooltipContent></Tooltip><dd>{deviation === null ? "—" : `${deviation > 0 ? "+" : ""}${ratioLabel(deviation)}`}</dd></div>
      </dl>
    </>}
  </div></OverviewWidget>;
}

export function OverviewSearch({ data, open }: { data: SearchDataset; open: () => void }) {
  const metrics = searchMetrics(data.current, data.phrases);
  const phrases = [...data.phrases].sort((a, b) => {
    const av = data.current.summaries[a.id].own.latest, bv = data.current.summaries[b.id].own.latest;
    if (av?.kind === "found" && bv?.kind === "found") return av.position - bv.position;
    if (av?.kind === "found") return -1;
    if (bv?.kind === "found") return 1;
    return Number(av?.kind !== "outside") - Number(bv?.kind !== "outside");
  }).slice(0, 3);
  return <OverviewWidget title="Поисковые позиции" open={open}><div className="p-3 text-xs">
    {!data.phrases.length ? <p className="py-4 text-muted-foreground">Поисковые фразы не настроены.</p> : <>
      <Tooltip><TooltipTrigger className="mb-2 text-left"><b className="text-lg">{metrics.top10.value ?? "—"}</b><span className="text-[var(--sub)]"> в ТОП-10 / {data.phrases.length} фраз</span></TooltipTrigger><TooltipContent>Последнее известное наблюдение по каждой фразе. ТОП-10 определим по {metrics.top10.eligible.length} из {data.phrases.length} фраз. Неизвестные позиции и недостаточная глубина поиска исключены.</TooltipContent></Tooltip>
      <div className="space-y-1">{phrases.map(phrase => {
        const summary = data.current.summaries[phrase.id].own;
        return <div key={phrase.id} className="flex items-center justify-between gap-2 border-b border-[var(--line)] py-1 text-[11px] last:border-0"><span className="min-w-0 truncate" title={phrase.label}>{phrase.label}</span><Tooltip><TooltipTrigger className="flex shrink-0 items-center gap-2"><b>{positionLabel(summary.latest)}</b><span className={summary.change === null || summary.change === 0 ? "text-muted-foreground" : summary.change > 0 ? "text-[var(--success)]" : "text-[var(--error)]"}>{summary.change === null ? "—" : summary.change === 0 ? "0" : `${summary.change > 0 ? "↑" : "↓"}${Math.abs(summary.change)}`}</span></TooltipTrigger><TooltipContent className="block">{positionDetail(summary.latest)}<div>Изменение от первого к последнему известному числовому наблюдению; вверх — улучшение.</div></TooltipContent></Tooltip></div>;
      })}</div>
      <Tooltip><TooltipTrigger className="mt-2 flex w-full justify-between text-[11px]"><span className="text-[var(--sub)]">Присутствие в ТОП-10</span><b className="font-medium">{ratioLabel(metrics.presence.value)}</b></TooltipTrigger><TooltipContent>Средняя доля определимых наблюдений в ТОП-10 с равным весом фраз. Данные по {metrics.presence.eligible.length} из {data.phrases.length} фраз.</TooltipContent></Tooltip>
      {metrics.top10.eligible.length < data.phrases.length && <div className="mt-1 text-[10px] text-muted-foreground">ТОП-10 определим по {metrics.top10.eligible.length} из {data.phrases.length} фраз</div>}
    </>}
  </div></OverviewWidget>;
}

export function OverviewPromotion({ data, open }: { data: PromotionData; open: () => void }) {
  const result = promotionTotals(data.days);
  const active = data.campaigns.filter(c => c.status === "Активна").length;
  return <OverviewWidget title="Продвижение" open={open}><div className="p-3 text-xs">
    <div className="mb-3 grid grid-cols-2 gap-3">{[{ label: "ДРР", value: result.drr, help: "Расходы / выручка атрибутированных рекламе заказов × 100%. Без рекламной выручки не определяется." }, { label: "Общая ДРР", value: result.totalDrr, help: "Расходы на рекламу / общая выручка заказов товара × 100%." }].map(m => <div key={m.label}><Tooltip><TooltipTrigger className="text-[11px] text-[var(--sub)]">{m.label}</TooltipTrigger><TooltipContent>{m.help}</TooltipContent></Tooltip><div className="mt-1 text-lg font-semibold">{ratioLabel(m.value)}</div></div>)}</div>
    {result.share !== null ? <div className="mb-2 flex h-5 overflow-hidden rounded bg-[var(--muted)]" aria-label="Доля рекламных заказов">
      {[{ label: "Заказы с рекламы", share: result.share, color: "var(--copper)" }, { label: "Остальные заказы", share: 100 - result.share, color: "var(--muted-foreground)" }].filter(s => s.share > 0).map(s => <Tooltip key={s.label}><TooltipTrigger className="h-full shrink-0" style={{ width: `${s.share}%`, background: s.color }} aria-label={`${s.label}: ${ratioLabel(s.share)}`} /><TooltipContent>{s.label}: {ratioLabel(s.share)}</TooltipContent></Tooltip>)}
    </div> : <div className="mb-2 text-[10px] text-muted-foreground">Доля не определена: нет сопоставимой статистики или заказов.</div>}
    <div className="flex justify-between gap-2 text-[11px]"><span className="text-[var(--sub)]">Рекламные заказы</span><b className="font-medium">{ratioLabel(result.share)}</b></div>
    <Tooltip><TooltipTrigger className="mt-2 flex w-full justify-between text-[11px]"><span className="text-[var(--sub)]">Активных кампаний</span><b className="font-medium">{active}</b></TooltipTrigger><TooltipContent>Кампании, участвовавшие в выбранном периоде, с текущим статусом «Активна». Не количество дней участия.</TooltipContent></Tooltip>
    {!data.campaigns.length && <p className="mt-2 text-[10px] text-muted-foreground">Нет кампаний в выбранном периоде.</p>}
  </div></OverviewWidget>;
}
