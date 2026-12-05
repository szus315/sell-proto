"use client";

import { useRef, useState } from "react";
import { Eye, EyeOff, Globe, Loader2, Plus, Search, Sparkles, X } from "lucide-react";
import type { Product } from "../../lib/products";
import type { Rival } from "../lib/product-competitors";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../components/ui/dialog";
import { Switch } from "../../components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { Modal } from "../../components/proc-ui";
import { initialMonitoring, mockCompetitorSearch, type MonitoringItem, type MonitoringPhrase } from "../lib/competitor-monitoring";

export function CompetitorMonitoring({ product, rivals, open, onClose }: { product: Product; rivals: Rival[]; open: boolean; onClose: () => void }) {
  const [items, setItems] = useState(() => initialMonitoring(rivals));
  const [phrases, setPhrases] = useState<MonitoringPhrase[]>(() => {
    const name = product.name.split(",")[0], short = product.name.split(" ").slice(0, 2).join(" ");
    return product.id === 1863 ? [] : [...new Set([name, short, product.article.replaceAll("-", " "), `${short} купить`, `${short} для проекта`, `${name} оригинал`, `${short} в наличии`])].map(label => ({ label, active: true }));
  });
  const [view, setView] = useState<"tracked" | "results">("tracked");
  const [results, setResults] = useState<string[]>([]);
  const [aiOnly, setAiOnly] = useState(false), [showHidden, setShowHidden] = useState(false);
  const [own, setOwn] = useState(true), [phraseDialog, setPhraseDialog] = useState(false);
  const [phrase, setPhrase] = useState(""), [sku, setSku] = useState("");
  const [notice, setNotice] = useState(""), [skuNotice, setSkuNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false), attempts = useRef(0);
  const active = phrases.filter(p => p.active);
  function patch(sku: string, value: Partial<MonitoringItem>) {
    setItems(old => old.map(item => item.sku === sku ? { ...item, ...value } : item));
  }
  async function search() {
    if (running.current) return;
    if (!active.length) { setNotice("Нет активных поисковых фраз. Настройте их в окне «Поисковые фразы»."); return; }
    running.current = true; setBusy(true); setNotice("Поиск выполняется…"); setView("results");
    try {
      const found = await mockCompetitorSearch(product, active.map(p => p.label), ++attempts.current);
      const added = found.filter(row => !results.includes(row.sku)).length;
      setItems(old => {
        const merged = new Map(old.map(row => [row.sku, row]));
        found.forEach(row => {
          const previous = merged.get(row.sku);
          merged.set(row.sku, previous ? { ...row, name: previous.name, tracked: previous.tracked, enrolled: previous.enrolled, hidden: previous.hidden } : row);
        });
        return [...merged.values()];
      });
      setResults(old => [...new Set([...old, ...found.map(row => row.sku)])]);
      setNotice(added ? `Результаты получены: ${found.length}. Новых товаров: ${added}.` : "Новые товары не найдены. Позиции результатов обновлены.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Ошибка поиска. Повторите попытку."); }
    finally { running.current = false; setBusy(false); }
  }
  function addSku() {
    const value = sku.trim();
    if (!/^\d{5,20}$/.test(value)) { setSkuNotice("Введите SKU: от 5 до 20 цифр."); return; }
    if (value === product.sku) { setSkuNotice("Это основной товар. Используйте его отдельный переключатель."); return; }
    const existing = items.find(row => row.sku === value);
    if (existing) patch(value, { tracked: true, enrolled: true });
    else setItems(old => [...old, { sku: value, name: `Товар Ozon · SKU ${value}`, img: product.img, tracked: true, enrolled: true, hidden: false, recommended: false, available: null, positions: [] }]);
    setSku(""); setSkuNotice("Товар добавлен в мониторинг. Карточка и фото — демонстрационные."); setView("tracked");
  }
  const rows = items.filter(row => view === "tracked" ? row.enrolled : results.includes(row.sku) && (!aiOnly || row.recommended) && (showHidden || !row.hidden))
    .sort((a, b) => view === "tracked" ? Number(b.tracked) - Number(a.tracked) : Number(b.recommended) - Number(a.recommended));
  return <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <DialogContent showCloseButton={false} className="flex h-[min(850px,92dvh)] w-[calc(100vw-32px)] max-w-[1400px] flex-col gap-3 overflow-hidden sm:max-w-[1400px]">
      <header className="flex shrink-0 items-start justify-between gap-3">
        <div><DialogTitle>Мониторинг конкурентов</DialogTitle><DialogDescription className="mt-1 text-xs">{product.name} · демонстрационные данные</DialogDescription></div>
        <button className="pc-icon" onClick={onClose} aria-label="Закрыть мониторинг"><X size={17} /></button>
      </header>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button className="pc-btn" onClick={() => setPhraseDialog(true)}>Поисковые фразы · {active.length}</button>
        <button className="pc-btn" disabled={busy} onClick={search}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}{busy ? "Поиск выполняется…" : "Найти конкурентов"}</button>
        <form className="ml-auto flex gap-2" onSubmit={e => { e.preventDefault(); addSku(); }}>
          <input className="w-44 rounded-md border bg-transparent px-2 py-1 text-xs" aria-label="SKU товара" placeholder="SKU товара" inputMode="numeric" value={sku} onChange={e => setSku(e.target.value)} />
          <button className="pc-btn" type="submit"><Plus size={14} />Добавить по SKU</button>
        </form>
      </div>
      {skuNotice && <p role="status" className="text-xs text-muted-foreground">{skuNotice}</p>}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b pb-2 text-xs">
        <nav className="flex gap-4" aria-label="Представления мониторинга">
          {([['tracked', 'Отслеживаемые товары'], ['results', 'Результаты поиска']] as const).map(([id, label]) => <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={view === id ? "font-medium text-[var(--copper)]" : "text-muted-foreground"}>{label} · {id === "tracked" ? items.filter(r => r.enrolled).length : results.length}</button>)}
        </nav>
        <label className="flex items-center gap-2">Мониторинг основного товара<Switch checked={own} onCheckedChange={setOwn} aria-label="Мониторинг основного товара" /></label>
      </div>
      {view === "results" && <div className="flex shrink-0 flex-wrap gap-5 text-xs">
        <label className="flex items-center gap-2"><Switch checked={aiOnly} onCheckedChange={setAiOnly} />Рекомендованные AI</label>
        <label className="flex items-center gap-2"><Switch checked={showHidden} onCheckedChange={setShowHidden} />Показывать скрытые</label>
      </div>}
      <p role="status" aria-live="polite" className="shrink-0 text-xs text-muted-foreground">{notice || "Включайте отслеживание напрямую. AI только рекомендует товары."}</p>
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-md border" aria-busy={busy}>
        <table className="w-full min-w-[650px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-popover text-muted-foreground"><tr>
            <th className="px-3 py-3 font-medium">Товар / SKU</th>
            {view === "results" && <><th className="px-3 py-3 font-medium">Позиция</th><th className="px-3 py-3 font-medium">Доступность</th><th className="px-3 py-3 font-medium">Доставка</th></>}
            <th className="px-3 py-3 font-medium">Отслеживать</th>{view === "results" && <th className="w-12"><span className="sr-only">Видимость</span></th>}
          </tr></thead>
          <tbody>{rows.map(row => <tr key={row.sku} className={`border-t hover:bg-muted/30 ${view === "results" && row.hidden ? "opacity-45" : ""}`}>
            <td className="px-3 py-2"><div className="flex items-center gap-3"><img src={row.img} alt="" className="h-10 w-10 shrink-0 rounded object-contain" /><div className="min-w-0"><div className="flex items-center gap-1.5"><a href={`https://www.ozon.ru/product/${row.sku}/`} target="_blank" rel="noopener noreferrer" className="line-clamp-2 max-w-[560px] hover:text-[var(--copper)] hover:underline">{row.name}</a>
              {view === "results" && row.recommended && <Tooltip><TooltipTrigger aria-label="Рекомендация AI" className="shrink-0 text-[var(--copper)]"><Sparkles size={14} /></TooltipTrigger><TooltipContent>AI считает товар прямым конкурентом. {row.reason}</TooltipContent></Tooltip>}
            </div><span className="text-[10px] text-muted-foreground">SKU {row.sku}</span></div></div></td>
            {view === "results" && <><td className="px-3 py-2 tabular-nums">{row.positions.length ? <Tooltip><TooltipTrigger className="border-b border-dotted">{Math.min(...row.positions.map(p => p.position))}</TooltipTrigger><TooltipContent><div>{row.positions.map(p => <div key={p.phrase}>{p.phrase} · {p.position}</div>)}</div></TooltipContent></Tooltip> : "—"}</td>
              <td className="whitespace-nowrap px-3 py-2">{row.available === null ? "Нет данных" : row.available ? "В продаже" : "Нет в продаже"}</td>
              <td className="px-3 py-2">{row.overseas === true && <span className="flex items-center gap-1 whitespace-nowrap text-muted-foreground"><Globe size={13} />Из-за рубежа</span>}</td></>}
            <td className="px-3 py-2"><Switch checked={row.tracked} onCheckedChange={tracked => patch(row.sku, { tracked, enrolled: true })} aria-label={`Отслеживать ${row.name}`} /></td>
            {view === "results" && <td className="px-3 py-2"><button className="pc-icon" onClick={() => patch(row.sku, { hidden: !row.hidden })} aria-label={row.hidden ? `Показать ${row.name}` : `Скрыть ${row.name}`} title={row.hidden ? "Вернуть в результаты" : "Скрыть результат"}>{row.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button></td>}
          </tr>)}</tbody>
        </table>
        {!rows.length && <div className="p-10 text-center text-xs text-muted-foreground">{busy ? "Ищем товары по активным фразам…" : view === "tracked" ? "Нет отслеживаемых товаров. Добавьте товар по SKU или найдите конкурентов." : !results.length ? "Запустите поиск по активным поисковым фразам." : "Нет товаров с текущими фильтрами."}</div>}
      </div>
      <footer className="shrink-0 text-[10px] text-muted-foreground">Показано: {rows.length} · Отключение мониторинга сохраняет историю. Скрытие не влияет на отслеживание.</footer>
      {phraseDialog && <Modal title="Поисковые фразы" desc="Поиск использует все активные фразы. Отключение не удаляет историю наблюдений." close={() => setPhraseDialog(false)}>
        <div className="max-h-[45dvh] space-y-3 overflow-auto py-2">{phrases.map((p, index) => <label key={p.label} className="flex items-center justify-between gap-4 text-xs"><span>{p.label}</span><Switch checked={p.active} onCheckedChange={active => setPhrases(old => old.map((row, i) => i === index ? { ...row, active } : row))} aria-label={`Использовать фразу ${p.label}`} /></label>)}{!phrases.length && <p className="text-xs text-muted-foreground">Добавьте первую поисковую фразу.</p>}</div>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const label = phrase.trim().replace(/\s+/g, " "); if (!label) return; setPhrases(old => old.some(p => p.label.toLocaleLowerCase() === label.toLocaleLowerCase()) ? old.map(p => p.label.toLocaleLowerCase() === label.toLocaleLowerCase() ? { ...p, active: true } : p) : [...old, { label, active: true }]); setPhrase(""); }}>
          <input className="min-w-0 flex-1 rounded-md border bg-transparent px-2 py-2 text-xs" aria-label="Новая поисковая фраза" placeholder="Новая поисковая фраза" maxLength={200} value={phrase} onChange={e => setPhrase(e.target.value)} /><button className="pc-btn" disabled={!phrase.trim()}>Добавить</button>
        </form>
      </Modal>}
    </DialogContent>
  </Dialog>;
}
