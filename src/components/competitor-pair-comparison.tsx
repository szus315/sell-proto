"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ExternalLink, X } from "lucide-react";
import type { Product } from "../../lib/products";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { competitorChange, competitorNumber as fmt, changeLabel, type RivalDataset, type RivalSummary } from "../lib/product-competitors";
import { positionDetail, positionLabel, searchDataset, type SearchObservation } from "../lib/search-positions";
import { productPeriodLabel, type ProductPeriod } from "./product-period";
import { demandDate } from "../lib/product-dynamics";
import { CompetitorPairHistory } from "./competitor-pair-history";

function historyMetrics(r: RivalSummary) {
  const prices = r.history.filter(d => d.price !== null);
  const known = r.history.filter(d => d.stock !== null);
  const enough = r.history.length > 0 && known.length / r.history.length >= 0.9;
  return { average: prices.length ? prices.reduce((s, d) => s + d.price!, 0) / prices.length : null,
    availability: enough && known.length ? known.filter(d => d.stock).length / known.length * 100 : null,
    out: enough ? known.filter(d => d.stock === false).length : null,
    latest: known.at(-1), coverage: r.history.length ? known.length / r.history.length : 0 };
}
function Row({ label, left, right, advantage = 0, help }: { label: string; left: ReactNode; right: ReactNode; advantage?: number; help?: string }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_minmax(150px,0.8fr)_minmax(0,1fr)] items-center gap-3 border-b border-[var(--line)] px-4 py-2 text-xs">
    <div className={`text-center tabular-nums ${advantage > 0 ? "text-[var(--success)] opacity-80" : ""}`}>{left}</div>
    <div className="text-center text-[var(--sub)]">{help ? <Tooltip><TooltipTrigger className="text-center text-[11px]">{label}</TooltipTrigger><TooltipContent>{help}</TooltipContent></Tooltip> : <span className="text-[11px]">{label}</span>}</div>
    <div className={`text-center tabular-nums ${advantage < 0 ? "text-[var(--success)] opacity-80" : ""}`}>{right}</div>
  </div>;
}
const advantage = (a: number | null, b: number | null) => a === null || b === null ? 0 : a - b;
function positionAdvantage(a: SearchObservation | null, b: SearchObservation | null) {
  if (a?.kind === "found" && b?.kind === "found") return b.position - a.position;
  if (a?.kind === "found" && b?.kind === "outside" && a.position <= b.depth) return 1;
  if (b?.kind === "found" && a?.kind === "outside" && b.position <= a.depth) return -1;
  return 0;
}
function Group({ children }: { children: ReactNode }) { return <h3 className="border-b border-[var(--line)] px-4 py-2 text-[11px] font-medium text-muted-foreground">{children}</h3>; }

export function CompetitorPairComparison({ product, period, data, rivalId, select, close }: {
  product: Product; period: ProductPeriod; data: RivalDataset; rivalId: string; select: (id: string) => void; close: () => void;
}) {
  const own = data.rivals[0], rival = data.rivals.find(r => r.id === rivalId && !r.own) ?? data.rivals[1];
  const pair = useMemo(() => [own, rival], [own, rival]);
  const search = useMemo(() => searchDataset(product, pair, period), [product, pair, period.start, period.end]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const a = historyMetrics(own), b = historyMetrics(rival);
  const share = (r: RivalSummary) => data.total !== null && data.total > 0 && r.sales !== null ? r.sales / data.total * 100 : null;
  const ownShare = share(own), rivalShare = share(rival);
  const position = (observation: SearchObservation | null) => <Tooltip><TooltipTrigger className="text-xs">{positionLabel(observation)}</TooltipTrigger><TooltipContent>{positionDetail(observation)}</TooltipContent></Tooltip>;
  const stock = (m: ReturnType<typeof historyMetrics>) => m.latest ? <span title={`Последнее известное наблюдение: ${demandDate(m.latest.time)}`}>{m.latest.stock ? "В наличии" : "Нет в наличии"}<span className="ml-1 text-[10px] text-muted-foreground">· {demandDate(m.latest.time)}</span></span> : "Нет данных";
  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent showCloseButton={false} className="flex max-h-[92dvh] w-[calc(100vw-32px)] max-w-[1050px] flex-col gap-0 overflow-hidden border border-[var(--border)] bg-[var(--card)] p-0 text-[var(--foreground)] sm:max-w-[1050px]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3"><div><DialogTitle>Сравнение товаров</DialogTitle><DialogDescription className="mt-1 text-xs">{productPeriodLabel(period)}</DialogDescription></div><button className="pc-icon" onClick={close} aria-label="Закрыть сравнение товаров"><X size={17} /></button></div>
      <div className="min-h-0 overflow-auto overscroll-contain" style={{ scrollbarWidth: "thin", scrollbarColor: "var(--border) transparent" }}>
        <div className="min-w-[590px]">
          <div className="sticky top-0 z-30 grid grid-cols-2 gap-6 border-b border-[var(--line)] bg-[var(--card)] px-4 py-3">
            {pair.map(r => <div key={r.id} className="min-w-0">
              <div className="mb-2 flex h-8 items-center gap-2 text-xs"><i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: r.color }} />{r.own ? <b className="font-medium text-[var(--copper)]">Наш товар</b> : <select className="min-w-0 w-full" aria-label="Конкурент для сравнения" value={rival.id} onChange={event => select(event.target.value)}>{data.rivals.filter(item => !item.own).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</div>
              <div className="flex items-start gap-3"><img src={r.img} alt="" className="h-14 w-14 shrink-0 rounded object-contain" /><div className="min-w-0"><a href={`https://www.ozon.ru/product/${r.sku}/`} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-xs hover:text-[var(--copper)]" title={r.name}>{r.name}</a><div className="mt-1 text-[10px] text-muted-foreground">SKU {r.sku}</div><a href={`https://www.ozon.ru/product/${r.sku}/`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-[var(--copper)]">Карточка Ozon<ExternalLink size={10} /></a></div></div>
            </div>)}
          </div>
          <Group>Продажи</Group>
          <Row label="Продажи за период" left={fmt(own.sales, " шт")} right={fmt(rival.sales, " шт")} advantage={advantage(own.sales, rival.sales)} help="Сопоставимые оценочные продажи всех товаров, как в основной таблице. Не фактические заказы нашего товара." />
          <Row label="Разница продаж" left={changeLabel(competitorChange(own.sales, rival.sales))} right={changeLabel(competitorChange(rival.sales, own.sales))} help="Каждая сторона сравнивается с противоположной: (свои продажи / продажи второго товара − 1) × 100%. При нулевой или неизвестной базе разница не определяется." />
          <Row label="Динамика продаж" left={changeLabel(own.change)} right={changeLabel(rival.change)} advantage={advantage(own.change, rival.change)} help="Изменение относительно предыдущего равного периода." />
          <Row label="Доля продаж" left={fmt(ownShare, "%", 1)} right={fmt(rivalShare, "%", 1)} advantage={advantage(ownShare, rivalShare)} help="Доля всей отслеживаемой выборки, включая наш товар, а не только этой пары. Не доля всего рынка Ozon." />
          <Group>Витринные цены</Group>
          <Row label="Последняя известная" left={fmt(own.price, " ₽")} right={fmt(rival.price, " ₽")} help="Последняя известная витринная цена в выбранном периоде. Один источник и условия наблюдения для обоих товаров." />
          <Row label="Средняя за период" left={fmt(a.average, " ₽", 1)} right={fmt(b.average, " ₽", 1)} help="Среднее известных дневных витринных цен. Пропуски исключаются, а не заменяются нулём." />
          <Row label="Отклонение от нашей цены" left={own.price !== null && own.price > 0 ? "База сравнения" : "—"} right={changeLabel(competitorChange(rival.price, own.price))} />
          <Group>Наличие</Group>
          <Row label="Последнее известное" left={stock(a)} right={stock(b)} help="Последнее известное состояние и дата наблюдения. При пропуске в последний день это может быть более раннее наблюдение; отсутствие данных не означает отсутствие товара." />
          <Row label="Доступность за период" left={fmt(a.availability, "%", 1)} right={fmt(b.availability, "%", 1)} advantage={advantage(a.availability, b.availability)} help={`Дни наличия / известные дни × 100%, только при покрытии не менее 90%. Покрытие: наш товар ${fmt(a.coverage * 100, "%")}, конкурент ${fmt(b.coverage * 100, "%")}.`} />
          <Row label="Дней без остатка" left={fmt(a.out, " дн")} right={fmt(b.out, " дн")} help="Подтверждённые дни отсутствия при покрытии истории не менее 90%. Неизвестные дни не включаются." />
          <Group>Рейтинг и отзывы</Group>
          <Row label="Рейтинг" left={fmt(own.rating, "", 1)} right={fmt(rival.rating, "", 1)} advantage={advantage(own.rating, rival.rating)} />
          <Row label="Количество отзывов" left={fmt(own.reviews)} right={fmt(rival.reviews)} help="Текущий доступный снимок отзывов из основной таблицы, не историческое значение на конец периода." />
          <Row label="Прирост отзывов за период" left="Нет данных" right="Нет данных" help="В существующем источнике нет истории отзывов. Прирост не восстанавливается из текущего количества и не заменяется нулём." />
          <Group>Поисковые позиции</Group>
          {search.phrases.length ? search.phrases.map(phrase => { const left = search.current.summaries[phrase.id][own.id].latest, right = search.current.summaries[phrase.id][rival.id].latest; return <Row key={phrase.id} label={phrase.label} left={position(left)} right={position(right)} advantage={positionAdvantage(left, right)} />; }) : <p className="px-4 py-3 text-xs text-muted-foreground">Поисковые фразы не настроены.</p>}
          <button className="flex w-full items-center justify-between border-b border-[var(--line)] px-4 py-3 text-xs font-medium" aria-expanded={historyOpen} aria-controls="competitor-pair-history" onClick={() => setHistoryOpen(value => !value)}>Историческая динамика<ChevronDown size={14} className={historyOpen ? "rotate-180" : ""} /></button>
          <div id="competitor-pair-history" hidden={!historyOpen}>{historyOpen && <CompetitorPairHistory key={rival.id} rivals={pair} />}</div>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
