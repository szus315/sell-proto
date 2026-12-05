"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Radar } from "lucide-react";
import type { Product } from "../../lib/products";
import { TooltipProvider } from "../../components/ui/tooltip";
import { Modal } from "../../components/proc-ui";
import { competitorData } from "../lib/product-competitors";
import type { ProductPeriod } from "./product-period";
import { CompetitorComparison } from "./competitor-comparison";
import { CompetitorHistory } from "./competitor-history";
import { SearchPositions } from "./search-positions";
import "./product-competitors.css";

export function ProductCompetitors({ p, period }: { p: Product; period: ProductPeriod }) {
  const [view, setView] = useState("comparison");
  const [monitoring, setMonitoring] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLElement>(null), second = useRef<HTMLElement>(null);
  const [currentSection, setCurrentSection] = useState(0);
  const activeSection = useRef(0);
  const navigated = useRef(false);
  const [viewport, setViewport] = useState({ height: 600, compact: false });
  const data = useMemo(() => competitorData(p, period), [p, period.start, period.end]);
  useLayoutEffect(() => {
    const element = scroll.current;
    if (!element || view !== "comparison") return;
    const measure = () => {
      const available = Math.floor(window.innerHeight - element.getBoundingClientRect().top - 16);
      const height = Math.max(360, Math.min(window.innerHeight - 32, available));
      const compact = window.innerWidth < 1024 || window.innerHeight < 760 || available < 420;
      setViewport((old) => old.height === height && old.compact === compact ? old : { height, compact });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.closest(".pd") ?? element);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [view, p.id]);
  useLayoutEffect(() => {
    if (view !== "comparison") return;
    const target = activeSection.current === 0 ? first.current : second.current;
    if (target) scroll.current?.scrollTo({ top: target.offsetTop, behavior: "auto" });
  }, [viewport.height, viewport.compact, view]);
  useEffect(() => {
    if (navigated.current) (currentSection === 0 ? first.current : second.current)?.focus({ preventScroll: true });
  }, [currentSection]);
  function go(index: number) {
    const target = index === 0 ? first.current : second.current;
    if (!target || !scroll.current) return;
    activeSection.current = index;
    navigated.current = true;
    setCurrentSection(index);
    scroll.current.scrollTo({ top: target.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <TooltipProvider>
    <div className="competitor-root flex min-w-0 flex-col gap-3">
      <nav className="flex items-center justify-between gap-3" aria-label="Разделы конкурентов">
        <div className="flex gap-4 text-xs">
          {[['comparison', 'Сравнение'], ['search', 'Поисковые позиции']].map(([id, label]) => <button key={id} aria-pressed={view === id}
            className={`border-b-2 py-2 ${view === id ? "border-[var(--copper)] text-[var(--foreground)]" : "border-transparent text-[var(--muted-foreground)]"}`} onClick={() => setView(id)}>{label}</button>)}
        </div>
        <button className="pc-btn" onClick={() => setMonitoring(true)}><Radar size={14} />Мониторинг</button>
      </nav>
      {view === "search" && <SearchPositions product={p} rivals={data.rivals} period={period} />}
      <div hidden={view !== "comparison"}>
        {data.rivals.length === 1 ? <div className="pd-placeholder"><b>Прямые конкуренты не настроены</b><span>Добавление отслеживаемых товаров появится в разделе «Мониторинг».</span><button className="pc-btn mt-2" onClick={() => setMonitoring(true)}>Мониторинг</button></div> :
          <div ref={scroll} className="competitor-scroll" data-compact={viewport.compact} style={{ height: viewport.height }} aria-label="Сравнение и историческая динамика">
            <section ref={first} className="competitor-section" tabIndex={-1} inert={currentSection !== 0} aria-label="Сравнение товаров">
              <div className="competitor-section-content"><CompetitorComparison data={data} /></div>
              <button className="competitor-section-link" onClick={() => go(1)}>Графики <ArrowDown size={13} /></button>
            </section>
            <section ref={second} className="competitor-section" tabIndex={-1} inert={currentSection !== 1} aria-label="Историческая динамика">
              <button className="competitor-section-link" onClick={() => go(0)}>Сравнение <ArrowUp size={13} /></button>
              <div className="competitor-section-content"><CompetitorHistory data={data} /></div>
            </section>
          </div>}
      </div>
      {monitoring && <Modal title="Мониторинг" desc="Управление отслеживаемыми конкурентами будет реализовано в следующей итерации." close={() => setMonitoring(false)}>
        <div className="py-4 text-xs text-[var(--sub)]">Сейчас доступно сравнение прямых конкурентов на демонстрационных данных. Близкие аналоги не входят в аналитику.</div>
      </Modal>}
    </div>
  </TooltipProvider>;
}
