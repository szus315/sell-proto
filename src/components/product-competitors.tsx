"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Radar } from "lucide-react";
import type { Product } from "../../lib/products";
import { TooltipProvider } from "../../components/ui/tooltip";
import { Modal } from "../../components/proc-ui";
import { competitorData } from "../lib/product-competitors";
import type { ProductPeriod } from "./product-period";
import { CompetitorComparison } from "./competitor-comparison";
import { CompetitorHistory } from "./competitor-history";
import "./product-competitors.css";

export function ProductCompetitors({ p, period }: { p: Product; period: ProductPeriod }) {
  const [view, setView] = useState("comparison");
  const [monitoring, setMonitoring] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLElement>(null), second = useRef<HTMLElement>(null);
  const [viewport, setViewport] = useState({ height: 600, snap: false });
  const data = useMemo(() => competitorData(p, period), [p, period.start, period.end]);
  useEffect(() => {
    const element = scroll.current;
    if (!element || view !== "comparison") return;
    const measure = () => {
      const height = Math.floor(window.innerHeight - element.getBoundingClientRect().top - 16);
      const snap = window.innerWidth >= 1024 && window.innerHeight >= 760 && height >= 420;
      setViewport((old) => old.height === height && old.snap === snap ? old : { height, snap });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.closest(".pd") ?? element);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [view, p.id]);
  function go(target: HTMLElement | null) {
    if (!target || !scroll.current) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (viewport.snap) scroll.current.scrollTo({ top: target.offsetTop, behavior });
    else target.scrollIntoView({ behavior, block: "start" });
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
      {view === "search" && <div className="pd-placeholder"><b>Поисковые позиции</b><span>Подраздел будет доступен в следующей итерации.</span></div>}
      <div hidden={view !== "comparison"}>
        {data.rivals.length === 1 ? <div className="pd-placeholder"><b>Прямые конкуренты не настроены</b><span>Добавление отслеживаемых товаров появится в разделе «Мониторинг».</span><button className="pc-btn mt-2" onClick={() => setMonitoring(true)}>Мониторинг</button></div> :
          <div ref={scroll} className="competitor-scroll" data-snap={viewport.snap} style={{ height: viewport.snap ? viewport.height : undefined }} tabIndex={0} aria-label="Сравнение и историческая динамика">
            <section ref={first} className="competitor-section" aria-label="Сравнение товаров">
              <CompetitorComparison data={data} />
              <button className="competitor-section-link" onClick={() => go(second.current)}>Графики <ArrowDown size={13} /></button>
            </section>
            <section ref={second} className="competitor-section" aria-label="Историческая динамика">
              <button className="competitor-section-link" onClick={() => go(first.current)}>Сравнение <ArrowUp size={13} /></button>
              <CompetitorHistory data={data} />
            </section>
          </div>}
      </div>
      {monitoring && <Modal title="Мониторинг" desc="Управление отслеживаемыми конкурентами будет реализовано в следующей итерации." close={() => setMonitoring(false)}>
        <div className="py-4 text-xs text-[var(--sub)]">Сейчас доступно сравнение прямых конкурентов на демонстрационных данных. Близкие аналоги не входят в аналитику.</div>
      </Modal>}
    </div>
  </TooltipProvider>;
}
