"use client";

import { useRef, useState } from "react";
import { Eye, EyeOff, Globe, Loader2, Plus, Search, Sparkles, X } from "lucide-react";
import type { Product } from "../../lib/products";
import type { Rival } from "../lib/product-competitors";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, DialogClose } from "../../components/ui/dialog";
import { Switch } from "../../components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../../components/ui/table";
import "./competitor-monitoring.css";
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
  const [skuDialog, setSkuDialog] = useState(false);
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
    setSku(""); setSkuNotice(""); setSkuDialog(false); setView("tracked");
  }
  const rows = items.filter(row => view === "tracked" ? row.enrolled : results.includes(row.sku) && (!aiOnly || row.recommended) && (showHidden || !row.hidden))
    .sort((a, b) => view === "tracked" ? Number(b.tracked) - Number(a.tracked) : Number(b.recommended) - Number(a.recommended));
  return <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <DialogContent showCloseButton={false} className="monitoring-dialog flex h-[min(850px,92dvh)] w-[calc(100vw-32px)] max-w-[1400px] flex-col gap-3 overflow-hidden sm:max-w-[1400px]">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div><DialogTitle>Мониторинг конкурентов</DialogTitle><DialogDescription className="mt-1 text-xs">{product.name}</DialogDescription></div>
        <button className="pc-icon" onClick={onClose} aria-label="Закрыть мониторинг"><X size={17} /></button>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Dialog open={phraseDialog} onOpenChange={setPhraseDialog}>
          <DialogTrigger render={<button className="pc-btn" />}>Поисковые фразы · {active.length}</DialogTrigger>
          <DialogContent showCloseButton={false} className="monitoring-dialog flex max-h-[80dvh] flex-col gap-3 sm:max-w-lg">
            <div className="flex shrink-0 items-center justify-between gap-3">
              <DialogTitle>Поисковые фразы</DialogTitle>
              <DialogClose render={<button className="pc-icon" aria-label="Закрыть поисковые фразы" />}><X size={17} /></DialogClose>
            </div>
            <DialogDescription className="shrink-0 text-xs">Активно: {active.length} из {phrases.length}</DialogDescription>
            <div className="monitoring-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {phrases.map((p, index) => <label key={p.label} className="flex flex-row items-center justify-between gap-4 border-b border-[var(--line)] py-2 text-xs last:border-0">
                <span className={p.active ? "min-w-0 break-words" : "min-w-0 break-words text-muted-foreground"}>{p.label}</span>
                <Switch className="shrink-0" checked={p.active} onCheckedChange={active => setPhrases(old => old.map((row, i) => i === index ? { ...row, active } : row))} aria-label={`Использовать фразу ${p.label}`} />
              </label>)}
              {!phrases.length && <p className="py-3 text-xs text-muted-foreground">Добавьте первую поисковую фразу.</p>}
            </div>
            <form className="flex shrink-0 gap-2 border-t border-[var(--line)] pt-3" onSubmit={e => { e.preventDefault(); const label = phrase.trim().replace(/\s+/g, " "); if (!label) return; setPhrases(old => old.some(p => p.label.toLocaleLowerCase() === label.toLocaleLowerCase()) ? old.map(p => p.label.toLocaleLowerCase() === label.toLocaleLowerCase() ? { ...p, active: true } : p) : [...old, { label, active: true }]); setPhrase(""); }}>
              <input className="min-w-0 flex-1" aria-label="Новая поисковая фраза" placeholder="Новая поисковая фраза" maxLength={200} value={phrase} onChange={e => setPhrase(e.target.value)} />
              <button className="pc-btn" disabled={!phrase.trim()}>Добавить</button>
            </form>
          </DialogContent>
        </Dialog>
        <button className="pc-primary" disabled={busy} onClick={search}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}{busy ? "Поиск выполняется…" : "Найти конкурентов"}</button>
        <Dialog open={skuDialog} onOpenChange={value => { setSkuDialog(value); if (value) setSkuNotice(""); }}>
          <DialogTrigger render={<button className="pc-btn ml-auto" />}><Plus size={14} />Добавить по SKU</DialogTrigger>
          <DialogContent showCloseButton={false} className="monitoring-dialog flex flex-col gap-3 sm:max-w-sm">
            <div className="flex items-center justify-between gap-3"><DialogTitle>Добавить по SKU</DialogTitle><DialogClose render={<button className="pc-icon" aria-label="Закрыть добавление по SKU" />}><X size={17} /></DialogClose></div>
            <DialogDescription className="sr-only">Введите SKU товара для включения мониторинга.</DialogDescription>
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); addSku(); }}>
              <input autoFocus className="min-w-0 flex-1" aria-label="SKU товара" aria-describedby={skuNotice ? "monitoring-sku-error" : undefined} placeholder="SKU товара" inputMode="numeric" value={sku} onChange={e => setSku(e.target.value)} />
              <button className="pc-primary" type="submit">Добавить</button>
            </form>
            {skuNotice && <p id="monitoring-sku-error" role="alert" className="text-xs text-muted-foreground">{skuNotice}</p>}
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-2 text-xs">
        <nav className="flex gap-4" aria-label="Представления мониторинга">
          {([['tracked', 'Отслеживаемые товары'], ['results', 'Результаты поиска']] as const).map(([id, label]) => <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={view === id ? "font-medium text-[var(--copper)]" : "text-muted-foreground"}>{label} · {id === "tracked" ? items.filter(r => r.enrolled).length : results.length}</button>)}
        </nav>
        <label className="flex flex-row items-center gap-2">Мониторинг основного товара<Switch checked={own} onCheckedChange={setOwn} aria-label="Мониторинг основного товара" /></label>
      </div>
      {view === "results" && <div className="flex shrink-0 flex-wrap gap-5 text-xs">
        <label className="flex flex-row items-center gap-2"><Switch checked={aiOnly} onCheckedChange={setAiOnly} />Рекомендованные AI</label>
        <label className="flex flex-row items-center gap-2"><Switch checked={showHidden} onCheckedChange={setShowHidden} />Показывать скрытые</label>
      </div>}
      {notice && <p role="status" aria-live="polite" className="shrink-0 text-xs text-muted-foreground">{notice}</p>}
      <div className="monitoring-table min-h-0 flex-1 overflow-hidden rounded-md border border-[var(--line)]" aria-busy={busy}>
        <Table className="w-full min-w-[650px] border-collapse text-left text-xs">
          <TableHeader className="sticky top-0 z-10 bg-[var(--card)] text-muted-foreground"><TableRow>
            <TableHead className="h-9 px-3 py-1.5 font-medium text-muted-foreground">Товар / SKU</TableHead>
            {view === "results" && <><TableHead className="h-9 px-3 py-1.5 font-medium text-muted-foreground">Позиция</TableHead><TableHead className="h-9 px-3 py-1.5 font-medium text-muted-foreground">Доступность</TableHead><TableHead className="h-9 px-3 py-1.5 font-medium text-muted-foreground">Доставка</TableHead></>}
            <TableHead className="h-9 px-3 py-1.5 font-medium text-muted-foreground">Отслеживать</TableHead>{view === "results" && <TableHead className="w-12"><span className="sr-only">Видимость</span></TableHead>}
          </TableRow></TableHeader>
          <TableBody>{rows.map(row => <TableRow key={row.sku} className={`border-[var(--line)] hover:bg-muted/30 ${view === "results" && row.hidden ? "opacity-45" : ""}`}>
            <TableCell className="whitespace-normal px-3 py-1.5"><div className="flex items-center gap-3"><img src={row.img} alt="" className="h-8 w-8 shrink-0 rounded object-contain" /><div className="min-w-0"><div className="flex items-center gap-1.5"><a href={`https://www.ozon.ru/product/${row.sku}/`} target="_blank" rel="noopener noreferrer" className="line-clamp-2 max-w-[560px] hover:text-[var(--copper)] hover:underline">{row.name}</a>
              {view === "results" && row.recommended && <Tooltip><TooltipTrigger aria-label="Рекомендация AI" className="shrink-0 text-[var(--copper)]"><Sparkles size={14} /></TooltipTrigger><TooltipContent>AI считает товар прямым конкурентом. {row.reason}</TooltipContent></Tooltip>}
            </div><span className="text-[10px] text-muted-foreground">SKU {row.sku}</span></div></div></TableCell>
            {view === "results" && <><TableCell className="px-3 py-1.5 tabular-nums">{row.positions.length ? <Tooltip><TooltipTrigger className="border-b border-dotted">{Math.min(...row.positions.map(p => p.position))}</TooltipTrigger><TooltipContent><div>{row.positions.map(p => <div key={p.phrase}>{p.phrase} · {p.position}</div>)}</div></TooltipContent></Tooltip> : "—"}</TableCell>
              <TableCell className="whitespace-nowrap px-3 py-1.5">{row.available === null ? "Нет данных" : row.available ? "В продаже" : "Нет в продаже"}</TableCell>
              <TableCell className="px-3 py-1.5">{row.overseas === true && <span className="flex items-center gap-1 whitespace-nowrap text-muted-foreground"><Globe size={13} />Из-за рубежа</span>}</TableCell></>}
            <TableCell className="px-3 py-1.5"><Switch checked={row.tracked} onCheckedChange={tracked => patch(row.sku, { tracked, enrolled: true })} aria-label={`Отслеживать ${row.name}`} /></TableCell>
            {view === "results" && <TableCell className="px-3 py-1.5"><button className="pc-icon" onClick={() => patch(row.sku, { hidden: !row.hidden })} aria-label={row.hidden ? `Показать ${row.name}` : `Скрыть ${row.name}`} title={row.hidden ? "Вернуть в результаты" : "Скрыть результат"}>{row.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button></TableCell>}
          </TableRow>)}
            {!rows.length && <TableRow><TableCell colSpan={view === "results" ? 6 : 2} className="whitespace-normal p-10 text-center text-xs text-muted-foreground">{busy ? "Ищем товары по активным фразам…" : view === "tracked" ? "Нет отслеживаемых товаров. Добавьте товар по SKU или найдите конкурентов." : !results.length ? "Запустите поиск по активным поисковым фразам." : "Нет товаров с текущими фильтрами."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <div className="shrink-0 text-[10px] text-muted-foreground">Показано: {rows.length}</div>
    </DialogContent>
  </Dialog>;
}
