"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { PERIOD_END, PERIOD_START } from "../../lib/products";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "../../components/ui/dropdown-menu";

export type ProductPeriod = { start: string; end: string };
const dateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const lastDay = dateInput(PERIOD_END);
export const defaultProductPeriod: ProductPeriod = {
  start: dateInput(PERIOD_START), end: lastDay,
};
const dayMs = 86400000;
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "short", timeZone: "UTC",
});
const durationFormat = new Intl.NumberFormat("ru-RU", {
  style: "unit", unit: "day", unitDisplay: "long",
});

export function productPeriodLabel({ start, end }: ProductPeriod) {
  const days = Math.round((Date.parse(end) - Date.parse(start)) / dayMs) + 1;
  const crossYear = start.slice(0, 4) !== end.slice(0, 4);
  const format = (value: string) => dateFormat.format(new Date(value)) +
    (crossYear ? ` ${value.slice(0, 4)}` : "");
  return `${format(start)} — ${format(end)} · ${durationFormat.format(days)}`;
}

const presets: { label: string; range: ProductPeriod }[] = [
  ...[7, 28, 90].map((days) => ({
    label: `Последние ${days} дней`,
    range: {
      start: new Date(Date.parse(lastDay) - (days - 1) * dayMs).toISOString().slice(0, 10),
      end: lastDay,
    },
  })),
  { label: "Текущий месяц", range: { start: lastDay.slice(0, 8) + "01", end: lastDay } },
  {
    label: "Прошлый месяц",
    range: {
      start: dateInput(new Date(PERIOD_END.getFullYear(), PERIOD_END.getMonth() - 1, 1)),
      end: dateInput(new Date(PERIOD_END.getFullYear(), PERIOD_END.getMonth(), 0)),
    },
  },
];

export function ProductPeriodPicker({ value, onChange }: {
  value: ProductPeriod;
  onChange: (range: ProductPeriod) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const valid = !!draft.start && !!draft.end && draft.start <= draft.end && draft.end <= lastDay;
  return (
    <DropdownMenu open={open} onOpenChange={(next) => {
      setOpen(next);
      if (next) setDraft(value);
    }}>
      <DropdownMenuTrigger className="pc-btn" aria-label={`Отчётный период: ${productPeriodLabel(value)}`}>
        <CalendarDays size={14} />
        {productPeriodLabel(value)}
        <ChevronDown size={13} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-72">
        <DropdownMenuGroup>
          {presets.map(({ label, range }) => (
            <DropdownMenuItem key={label} onClick={() => {
              onChange(range);
              setOpen(false);
            }}>
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <form className="mt-1 flex flex-col gap-3 border-t border-[var(--border)] p-2"
          onKeyDown={(event) => { if (event.key !== "Escape") event.stopPropagation(); }}
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid) return;
            onChange({ ...draft });
            setOpen(false);
          }}>
          <span className="text-xs font-medium">Произвольный диапазон</span>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex min-w-0 flex-col gap-1 text-xs">
              С
              <input type="date" required aria-label="Начало периода" value={draft.start}
                max={draft.end || lastDay}
                className="min-w-0 rounded border border-[var(--border)] bg-[var(--background)] p-2 text-[var(--foreground)]"
                onChange={(event) => setDraft({ ...draft, start: event.target.value })} />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs">
              По
              <input type="date" required aria-label="Конец периода" value={draft.end}
                min={draft.start} max={lastDay}
                className="min-w-0 rounded border border-[var(--border)] bg-[var(--background)] p-2 text-[var(--foreground)]"
                onChange={(event) => setDraft({ ...draft, end: event.target.value })} />
            </label>
          </div>
          <button type="submit" className="pc-btn justify-center disabled:opacity-40" disabled={!valid}>
            Применить
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
