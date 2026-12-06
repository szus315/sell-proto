"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Info } from "lucide-react";
import type { Product } from "../../lib/products";
import type { Rival } from "../lib/product-competitors";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { dailySearch, defaultSearchSelection, positionDetail, positionLabel, searchDataset, searchMetrics, type SearchMetric } from "../lib/search-positions";
import { productPeriodLabel, type ProductPeriod } from "./product-period";
import { SearchPositionChart } from "./search-position-chart";
import { SearchPositionMatrix } from "./search-position-matrix";
import "./analytical-workspace.css";

const number = (value: number | null, percent = false) => value === null ? "—" : new Intl.NumberFormat("ru-RU", { maximumFractionDigits: percent ? 1 : 0 }).format(value) + (percent ? "%" : "");
const metricHelp = {
  phrases: "Все активные отслеживаемые поисковые фразы. Состав одинаков для текущего и предыдущего периода; настройка мониторинга здесь недоступна.",
  top10: "Количество фраз, где наш товар входит в ТОП-10 по последнему известному наблюдению периода. Неизвестные результаты исключены, а не считаются отрицательными. Если товар не найден и глубина меньше 10, результат неизвестен.",
  top50: "Количество фраз, где наш товар входит в ТОП-50 по последнему известному наблюдению периода. При ненахождении товара глубина меньше 50 не позволяет определить ТОП-50. Частичный результат сопровождается числом фраз с достаточными данными.",
  presence: "Для каждой фразы: наблюдения в ТОП-10 / все наблюдения, позволяющие определить ТОП-10. Затем среднее этих долей с одинаковым весом каждой фразы. Используются исходные наблюдения, включая несколько в день. Неизвестные и недостаточно глубокие ненахождения исключены. Фразы без определимых наблюдений не входят в среднее; покрытие показано отдельно.",
};

export function SearchPositions({ product, rivals, period }: { product: Product; rivals: Rival[]; period: ProductPeriod }) {
  const data = useMemo(() => searchDataset(product, rivals, period), [product, rivals, period.start, period.end]);
  const [selection, setSelection] = useState(() => {
    const phraseId = data.phrases[0]?.id ?? "";
    return { phraseId, ids: phraseId ? defaultSearchSelection(rivals, data.current.summaries[phraseId]) : [], highlighted: null as string | null };
  });
  const phrase = data.phrases.find((p) => p.id === selection.phraseId) ?? data.phrases[0];
  const days = useMemo(() => phrase ? dailySearch(data.current.history[phrase.id]) : [], [data, phrase]);
  const current = useMemo(() => searchMetrics(data.current, data.phrases), [data]);
  const previous = useMemo(() => searchMetrics(data.previous, data.phrases), [data]);
  const workspace = useRef<HTMLDivElement>(null), panels = useRef<HTMLDivElement>(null);
  const historyPanel = useRef<HTMLElement>(null), matrixPanel = useRef<HTMLElement>(null);
  const [section, setSection] = useState(0);
  const activeSection = useRef(0), navigated = useRef(false);
  const [viewport, setViewport] = useState({ height: 480, desktop: false });
  useLayoutEffect(() => {
    const element = workspace.current;
    if (!element) return;
    const measure = () => {
      const desktop = window.innerWidth >= 1024;
      const height = Math.max(380, Math.floor(window.innerHeight - element.getBoundingClientRect().top - 16));
      setViewport((old) => old.height === height && old.desktop === desktop ? old : { height, desktop });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.closest(".pd") ?? element);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [product.id, data.phrases.length]);
  useLayoutEffect(() => {
    const target = activeSection.current === 0 ? historyPanel.current : matrixPanel.current;
    if (target) panels.current?.scrollTo({ top: target.offsetTop, behavior: "auto" });
  }, [viewport.height, viewport.desktop]);
  useEffect(() => {
    if (navigated.current) (section === 0 ? historyPanel.current : matrixPanel.current)?.focus({ preventScroll: true });
  }, [section]);
  function go(index: number) {
    const target = index === 0 ? historyPanel.current : matrixPanel.current;
    if (!target || !panels.current) return;
    activeSection.current = index;
    navigated.current = true;
    setSection(index);
    panels.current.scrollTo({ top: target.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function choosePhrase(id: string) {
    setSelection((old) => old.phraseId === id ? old : { phraseId: id, ids: defaultSearchSelection(rivals, data.current.summaries[id]), highlighted: null });
  }
  function chooseCell(phraseId: string, rivalId: string) {
    setSelection((old) => {
      const ids = old.phraseId === phraseId ? old.ids : defaultSearchSelection(rivals, data.current.summaries[phraseId]);
      return { phraseId, ids: ids.includes(rivalId) ? ids : [...ids, rivalId], highlighted: rivalId };
    });
    go(0);
  }
  function toggle(id: string) {
    setSelection((old) => ({ ...old, ids: old.ids.includes(id) ? old.ids.filter((key) => key !== id) : [...old.ids, id], highlighted: old.highlighted === id ? null : old.highlighted }));
  }
  if (!phrase) return <section className="pd-placeholder"><b>Поисковые фразы не настроены</b><span>Добавление фраз появится в подразделе «Мониторинг».</span></section>;
  const phraseMetric: SearchMetric = { value: data.phrases.length, eligible: data.phrases.map((p) => p.id) };
  const metrics = [
    { id: "phrases", label: "Поисковых фраз", now: phraseMetric, before: phraseMetric, percent: false },
    { id: "top10", label: "В ТОП-10", now: current.top10, before: previous.top10, percent: false },
    { id: "top50", label: "В ТОП-50", now: current.top50, before: previous.top50, percent: false },
    { id: "presence", label: "Присутствие в ТОП-10", now: current.presence, before: previous.presence, percent: true },
  ] as const;
  return <div className="flex min-w-0 flex-col gap-3">
    <section className="grid grid-cols-2 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)] lg:grid-cols-4" aria-label="Поисковая видимость нашего товара">
      {metrics.map((metric) => {
        const comparable = metric.now.value !== null && metric.before.value !== null && metric.now.eligible.join() === metric.before.eligible.join();
        const delta = comparable ? metric.now.value! - metric.before.value! : null;
        return <div key={metric.id} className="border-r border-[var(--line)] px-4 py-3 last:border-r-0">
          <Tooltip>
            <TooltipTrigger className="flex items-center gap-1.5 text-left text-xs text-[var(--sub)]">{metric.label}<Info size={11} className="shrink-0" /></TooltipTrigger>
            <TooltipContent className="block">{metricHelp[metric.id]}<div className="mt-1">Определимо по {metric.now.eligible.length} из {data.phrases.length} фраз.</div></TooltipContent>
          </Tooltip>
          <div className="mt-1 text-xl font-semibold">{number(metric.now.value, metric.percent)}</div>
          <Tooltip>
            <TooltipTrigger className={`mt-1 text-[10px] ${delta === null || delta === 0 ? "text-[var(--muted-foreground)]" : delta > 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
              {delta === null ? "Нет сопоставимых данных" : delta === 0 ? "Без изменений" : `${delta > 0 ? "+" : ""}${number(delta)} ${metric.percent ? "п.п." : "фраз"}`}
            </TooltipTrigger>
            <TooltipContent className="block"><div>Предыдущий период: {productPeriodLabel(data.previousPeriod)}</div><div>Значение: {number(metric.before.value, metric.percent)} · фраз с данными: {metric.before.eligible.length}</div><div className="mt-1">Сравнение только при одинаковом наборе фраз с определимым результатом.</div></TooltipContent>
          </Tooltip>
          <div className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">Ранее: {comparable ? number(metric.before.value, metric.percent) : "—"}</div>
          {metric.now.eligible.length < data.phrases.length && <div className="mt-0.5 text-[10px] text-[var(--warning)]">Данные по {metric.now.eligible.length} из {data.phrases.length} фраз</div>}
        </div>;
      })}
    </section>
    <div ref={workspace} className="analytical-workspace grid min-h-0 min-w-0 lg:grid-cols-[minmax(230px,0.9fr)_minmax(0,3fr)]" style={{ height: viewport.desktop ? viewport.height : undefined }}>
      <aside className="analytical-sidebar-left flex min-h-0 min-w-0 flex-col overflow-hidden" aria-label="Отслеживаемые поисковые фразы">
        <div className="analytical-panel-heading">Поисковые фразы · {data.phrases.length}</div>
        <div className="analytical-scroll max-h-60 min-h-0 flex-1 overflow-y-auto overscroll-contain lg:max-h-none">
          {data.phrases.map((item) => {
            const summary = data.current.summaries[item.id].own;
            return <button key={item.id} aria-pressed={phrase.id === item.id}
              className="block w-full border-b border-l-2 border-b-[var(--line)] px-3 py-2.5 text-left"
              style={{ borderLeftColor: phrase.id === item.id ? "var(--copper)" : "transparent", background: phrase.id === item.id ? "var(--selected)" : undefined }} onClick={() => choosePhrase(item.id)}>
              <span className="line-clamp-2 text-xs">{item.label}</span>
              <span className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                <span title={positionDetail(summary.latest)} className="font-medium">{positionLabel(summary.latest)}</span>
                <span className={`inline-flex items-center gap-0.5 ${summary.change === null || summary.change === 0 ? "text-[var(--muted-foreground)]" : summary.change > 0 ? "text-[var(--success)]" : "text-[var(--error)]"}`} title="Изменение от первого к последнему известному числовому наблюдению; вверх — улучшение">
                  {summary.change === null ? "—" : summary.change === 0 ? "Без изменений" : <>{summary.change > 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}{Math.abs(summary.change)}</>}
                </span>
              </span>
              <span className="mt-1 block text-[10px] text-[var(--muted-foreground)]" title={`ТОП-10 определим в ${summary.knownTop10} из ${summary.observations} наблюдений`}>Присутствие в ТОП-10: {number(summary.presence, true)}</span>
            </button>;
          })}
        </div>
      </aside>
      <div ref={panels} className="relative min-h-0 min-w-0 overflow-hidden" style={{ height: viewport.desktop ? "100%" : viewport.height, overflowAnchor: "none" }} aria-label="История и матрица поисковых позиций">
        <section ref={historyPanel} className="flex h-full min-h-0 flex-col" tabIndex={-1} inert={section !== 0} aria-label="История поисковых позиций">
          <SearchPositionChart days={days} all={rivals} selected={selection.ids} phrase={phrase.label} highlighted={selection.highlighted} toggle={toggle} />
          <button className="competitor-section-link" onClick={() => go(1)}>Позиции по фразам <ArrowDown size={13} /></button>
        </section>
        <section ref={matrixPanel} className="flex h-full min-h-0 flex-col" tabIndex={-1} inert={section !== 1} aria-label="Матрица позиций по фразам">
          <button className="competitor-section-link" onClick={() => go(0)}>История позиций <ArrowUp size={13} /></button>
          <SearchPositionMatrix rivals={rivals} phrases={data.phrases} data={data.current} phraseId={phrase.id} selected={selection.ids} highlighted={selection.highlighted}
            choosePhrase={choosePhrase} chooseCell={chooseCell} toggle={toggle} />
        </section>
      </div>
    </div>
  </div>;
}
