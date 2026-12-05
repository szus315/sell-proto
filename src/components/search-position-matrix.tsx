"use client";

import { Eye, EyeOff } from "lucide-react";
import type { Rival } from "../lib/product-competitors";
import { positionColor, positionDetail, positionLabel, searchOrder, type SearchPeriodData, type SearchPhrase } from "../lib/search-positions";

export function SearchPositionMatrix({ rivals, phrases, data, phraseId, selected, highlighted, choosePhrase, chooseCell, toggle }: {
  rivals: Rival[]; phrases: SearchPhrase[]; data: SearchPeriodData; phraseId: string; selected: string[]; highlighted: string | null;
  choosePhrase: (id: string) => void; chooseCell: (phrase: string, rival: string) => void; toggle: (id: string) => void;
}) {
  const rows = [...rivals].sort((a, b) => Number(b.own) - Number(a.own) || searchOrder(a, b, data.summaries[phraseId]));
  return <section className="min-w-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--card)]" aria-label="Матрица поисковых позиций">
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
      <h3 className="text-xs font-medium">Позиции по фразам <span className="ml-1 text-[10px] font-normal text-[var(--muted-foreground)]">Экспериментальный вид</span></h3>
      <div className="flex flex-wrap gap-3 text-[10px] text-[var(--sub)]">
        {[["var(--success)", "1–3", 0.75], ["var(--success)", "4–10", 0.4], ["var(--warning)", "11–20", 0.6], ["var(--error)", "21+", 0.6], ["var(--muted-foreground)", "Нет данных", 0.5]].map(([color, label, opacity]) =>
          <span key={String(label)} className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-[2px]" style={{ background: String(color), opacity: Number(opacity) }} />{label}</span>)}
        <span>&gt;N — вне просмотренной выдачи</span>
      </div>
    </div>
    <div className="max-h-[440px] overflow-auto overscroll-contain" tabIndex={0} aria-label="Прокручиваемая таблица позиций">
      <table className="w-full border-separate border-spacing-0 text-xs tabular-nums" style={{ minWidth: 240 + phrases.length * 130 }}>
        <thead className="sticky top-0 z-30 bg-[var(--elevated)] text-[var(--sub)]"><tr className="h-14">
          <th className="sticky left-0 z-40 w-60 min-w-60 border-b border-[var(--line)] bg-[var(--elevated)] px-3 text-left font-medium">Товар</th>
          {phrases.map((phrase) => <th key={phrase.id} className="w-36 min-w-32 border-b-2 px-2 font-medium" style={{ borderColor: phrase.id === phraseId ? "var(--copper)" : "var(--line)" }}>
            <button className={`line-clamp-2 w-full text-center text-[11px] ${phrase.id === phraseId ? "text-[var(--copper)]" : ""}`} aria-pressed={phrase.id === phraseId} title={phrase.label} onClick={() => choosePhrase(phrase.id)}>{phrase.label}</button>
          </th>)}
        </tr></thead>
        <tbody>{rows.map((rival) => <tr key={rival.id} className={rival.own ? "sticky top-14 z-20" : ""} onClick={() => toggle(rival.id)}>
          <td className="sticky left-0 z-10 border-b border-[var(--line)] px-3 py-2" style={{ background: highlighted === rival.id ? "var(--selected)" : "var(--card)" }}>
            <button className="flex w-full items-center gap-2 text-left" aria-pressed={selected.includes(rival.id)} onClick={(event) => { event.stopPropagation(); toggle(rival.id); }} title={rival.name}>
              <i className="h-2.5 w-2.5 shrink-0 rounded-[2px] border" style={{ borderColor: rival.color, background: selected.includes(rival.id) ? rival.color : "transparent" }} />
              <span className="line-clamp-1 max-w-44 text-[11px]">{rival.own ? "Наш товар" : rival.name.split(" · ").at(-1)}</span>
              {selected.includes(rival.id) ? <Eye size={11} className="ml-auto shrink-0 text-[var(--sub)]" /> : <EyeOff size={11} className="ml-auto shrink-0 text-[var(--muted-foreground)]" />}
            </button>
          </td>
          {phrases.map((phrase) => {
            const observation = data.summaries[phrase.id][rival.id].latest;
            const outside = observation?.kind === "outside";
            return <td key={phrase.id} className="border-b border-[var(--line)] p-0 text-center"
              style={{ background: positionColor(observation), boxShadow: phrase.id === phraseId ? "inset 1px 0 var(--selected-border), inset -1px 0 var(--selected-border)" : undefined }}>
              <button className={`h-10 w-full px-2 ${outside ? "italic text-[var(--error)]" : observation?.kind === "found" ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}
                title={positionDetail(observation)} aria-label={`${rival.name}, ${phrase.label}: ${positionLabel(observation)}. Показать на графике.`}
                onClick={(event) => { event.stopPropagation(); chooseCell(phrase.id, rival.id); }}>
                {positionLabel(observation)}
              </button>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
