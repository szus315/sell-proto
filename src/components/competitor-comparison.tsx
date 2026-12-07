"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns2, Info } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { changeLabel, competitorNumber as fmt, type RivalDataset, type RivalSummary } from "../lib/product-competitors";

import type { Product } from "../../lib/products";
import type { ProductPeriod } from "./product-period";
import { CompetitorPairComparison } from "./competitor-pair-comparison";
import { searchDataset, positionLabel, positionDetail } from "../lib/search-positions";

type Sort = "price" | "sales" | "change" | "stock" | "rating" | "reviews" | "position";
const cols: [Sort, string][] = [["price", "Витринная цена"], ["sales", "Продажи"], ["change", "Динамика продаж"], ["stock", "Наличие"], ["rating", "Рейтинг"], ["reviews", "Отзывы"], ["position", "Позиция в поиске"]];
export function Availability({ value }: { value: boolean | null }) {
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] text-[var(--sub)]">
    <i className="h-1.5 w-1.5 rounded-full" style={{ background: value === null ? "var(--muted-foreground)" : value ? "var(--success)" : "var(--error)" }} />
    {value === null ? "Нет данных" : value ? "В наличии" : "Нет в наличии"}
  </span>;
}
function SalesSpark({ rival }: { rival: RivalSummary }) {
  const max = Math.max(1, ...rival.history.map((d) => d.sales ?? 0));
  const lines: string[] = []; let line = "";
  rival.history.forEach((day, i) => {
    if (day.sales === null) { if (line) lines.push(line); line = ""; }
    else line += `${i / Math.max(1, rival.history.length - 1) * 56},${18 - day.sales / max * 16} `;
  });
  if (line) lines.push(line);
  return <svg width="56" height="20" aria-hidden="true">{lines.map((points, i) => <polyline key={i} points={points} fill="none" stroke={rival.color} strokeWidth="1.3" />)}</svg>;
}
export function CompetitorComparison({ data, product, period }: { data: RivalDataset; product: Product; period: ProductPeriod }) {
  const [pairId, setPairId] = useState<string | null>(null);
  const search = useMemo(() => searchDataset(product, data.rivals, period), [product, data.rivals, period.start, period.end]);
  const [sort, setSort] = useState<{ key: Sort; desc: boolean }>({ key: "sales", desc: true });
  const [phrase, setPhrase] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ownRow = useRef<HTMLTableRowElement>(null);
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());
  const observation = (r: RivalSummary) => search.current.summaries[search.phrases[phrase]?.id]?.[r.id]?.latest ?? null;
  const own = data.rivals[0];
  const share = data.total && own.sales !== null ? own.sales / data.total * 100 : null;
  const previousShare = data.previousTotal && own.previous !== null ? own.previous / data.previousTotal * 100 : null;
  const kpis = [
    { label: "Место по продажам", value: data.rank, previous: data.previousRank, suffix: ` / ${data.rivals.length}`, help: "Место по оценочным продажам внутри отслеживаемой выборки прямых конкурентов, включая наш товар. Не место на всём Ozon. При неполных продажах не рассчитывается." },
    { label: "Доля продаж", value: share, previous: previousShare, suffix: "%", help: "Оценочные продажи нашего товара / оценочные продажи всей отслеживаемой выборки. Все товары используют один демонстрационный источник; это не наши фактические заказы." },
    { label: "Наша цена", value: own.price, previous: own.previousPrice, suffix: " ₽", help: "Последняя известная витринная цена в выбранном периоде. Ранее — последнее известное наблюдение предыдущего периода такой же длительности." },
    { label: "Медиана цен", value: data.median, previous: data.previousMedian, suffix: " ₽", help: "Медиана последних известных витринных цен всех прямых конкурентов. Наш товар не включён, неизвестные цены пропускаются. Выбор товаров на графике не влияет на медиану." },
  ];
  const value = (r: RivalSummary, key: Sort): number | null => key === "position" ? observation(r)?.kind === "found" ? (observation(r) as { position: number }).position : null : key === "stock" ? r.stock === null ? null : Number(r.stock) : r[key];
  const rows = [own, ...data.rivals.filter((r) => !r.own).sort((a, b) => {
    const av = value(a, sort.key), bv = value(b, sort.key);
    if (av === null) return bv === null ? 0 : 1;
    if (bv === null) return -1;
    return (av - bv) * (sort.desc ? -1 : 1);
  })];
  function jump(id: string) {
    const container = scroller.current, row = rowRefs.current.get(id);
    if (!container || !row) return;
    const top = row.getBoundingClientRect().top - container.getBoundingClientRect().top;
    const pinned = 44 + (ownRow.current?.getBoundingClientRect().height ?? 64);
    if (top < pinned || top + row.offsetHeight > container.clientHeight) container.scrollTo({ top: container.scrollTop + top - pinned - 4, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setHover(id);
  }
  return <div className="flex min-h-0 flex-1 flex-col gap-3">
    <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)] lg:grid-cols-4">
      {kpis.map((kpi) => <div key={kpi.label} className="border-r border-[var(--line)] px-4 py-3 last:border-0">
        <Tooltip><TooltipTrigger className="flex items-center gap-1 text-xs text-[var(--sub)]">{kpi.label}<Info size={11} /></TooltipTrigger><TooltipContent>{kpi.help}</TooltipContent></Tooltip>
        <div className="mt-1 text-xl font-semibold">{fmt(kpi.value, kpi.suffix, kpi.label === "Доля продаж" ? 1 : 0)}</div>
        <div className="text-[10px] text-[var(--muted-foreground)]">Ранее: {fmt(kpi.previous, kpi.suffix, kpi.label === "Доля продаж" ? 1 : 0)}</div>
      </div>)}
    </div>
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <span className="text-[11px] text-[var(--sub)]">Прямые конкуренты · {data.rivals.length - 1} · оценочные продажи</span>
        <label className="flex items-center gap-2 text-[10px] text-[var(--sub)]">Поисковая фраза
          <select aria-label="Поисковая фраза" className="max-w-64 rounded border border-[var(--border)] bg-[var(--elevated)] px-2 py-1 text-xs" value={phrase} onChange={(e) => setPhrase(Number(e.target.value))}>
            {search.phrases.map((item, i) => <option key={item.id} value={i}>{item.label}</option>)}
          </select>
        </label>
      </div>
      <div className="px-3 pb-3">
        {data.total !== null && data.total > 0 ? <div className="flex h-6 overflow-hidden rounded" aria-label="Распределение оценочных продаж">
          {[...data.rivals].sort((a, b) => Number(b.own) - Number(a.own) || (b.sales ?? 0) - (a.sales ?? 0)).map((r) => <Tooltip key={r.id}>
            <TooltipTrigger className="h-full shrink-0 transition-opacity" aria-label={`${r.name}: ${fmt(r.sales)} продаж`} onClick={() => jump(r.id)}
              onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(r.id)} onBlur={() => setHover(null)}
              style={{ width: `${(r.sales ?? 0) / data.total! * 100}%`, background: r.color, opacity: hover && hover !== r.id ? 0.3 : 1 }} />
            <TooltipContent className="block"><b>{r.name}</b><div>{fmt(r.sales)} продаж · {fmt((r.sales ?? 0) / data.total! * 100, "%", 1)}</div></TooltipContent>
          </Tooltip>)}
        </div> : <div className="text-xs text-[var(--warning)]">{data.total === 0 ? "Нет продаж за период" : "История продаж неполная — место и доли не определены"}</div>}
      </div>
      <div ref={scroller} className="competitor-table-scroll min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[1050px] border-separate border-spacing-0 text-xs tabular-nums">
          <thead className="sticky top-0 z-30 bg-[var(--elevated)] text-[var(--sub)]"><tr className="h-11">
            <th className="px-3 text-left font-medium">Товар</th>
            {cols.map(([key, text]) => <th key={key} className="px-3 text-right font-medium" aria-sort={sort.key === key ? sort.desc ? "descending" : "ascending" : "none"}>
              <button className="inline-flex items-center gap-1 whitespace-nowrap" onClick={() => setSort((old) => ({ key, desc: old.key === key ? !old.desc : true }))}>{text}{sort.key === key ? sort.desc ? <ArrowDown size={11} /> : <ArrowUp size={11} /> : <ArrowUpDown size={11} />}</button>
            </th>)}
            <th className="w-12 px-3"><span className="sr-only">Попарное сравнение</span></th>
          </tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} ref={(node) => { if (node) rowRefs.current.set(r.id, node); else rowRefs.current.delete(r.id); if (r.own) ownRow.current = node; }}
            className={r.own ? "sticky top-11 z-20" : ""}
            onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(r.id)} onBlur={() => setHover(null)}
            style={{ background: hover === r.id ? "var(--selected)" : "var(--card)" }}>
            <td className="border-b border-[var(--line)] px-3 py-2"><div className="flex items-center gap-2">
              <i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: r.color }} /><img src={r.img} alt="" className="h-9 w-9 rounded object-cover" />
              <div className="w-56"><a href={`https://www.ozon.ru/product/${r.sku}/`} target="_blank" rel="noreferrer" className="line-clamp-2 hover:text-[var(--copper)]">{r.name}</a><div className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">{r.own ? "Наш товар · " : ""}SKU {r.sku}</div></div>
            </div></td>
            <td className="border-b border-[var(--line)] px-3 text-right whitespace-nowrap">{fmt(r.price, " ₽")}</td>
            <td className="border-b border-[var(--line)] px-3 text-right">{fmt(r.sales)}{r.coverage < 1 && <div className="text-[9px] text-[var(--warning)]">{fmt(r.coverage * 100, "%")} данных</div>}</td>
            <td className="border-b border-[var(--line)] px-3"><div className="flex items-center justify-end gap-2"><SalesSpark rival={r} /><span className={r.change === null ? "text-[var(--muted-foreground)]" : r.change >= 0 ? "text-[var(--success)]" : "text-[var(--error)]"}>{changeLabel(r.change)}</span></div></td>
            <td className="border-b border-[var(--line)] px-3 text-right"><Availability value={r.stock} /></td>
            <td className="border-b border-[var(--line)] px-3 text-right">{fmt(r.rating, "", 1)}</td>
            <td className="border-b border-[var(--line)] px-3 text-right">{fmt(r.reviews)}</td>
            <td className="border-b border-[var(--line)] px-3 text-right"><span title={positionDetail(observation(r))}>{positionLabel(observation(r))}</span></td>
            <td className="border-b border-[var(--line)] px-3">{!r.own && <Tooltip><TooltipTrigger className="pc-icon" aria-label={`Сравнить с нашим товаром: ${r.name}`} onClick={() => setPairId(r.id)}><Columns2 size={15} /></TooltipTrigger><TooltipContent>Сравнить с нашим товаром</TooltipContent></Tooltip>}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>
    {pairId && <CompetitorPairComparison product={product} period={period} data={data} rivalId={pairId} select={setPairId} close={() => setPairId(null)} />}
  </div>;
}
