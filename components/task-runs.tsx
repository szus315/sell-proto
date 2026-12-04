"use client";
import { useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import {
  cats,
  date,
  duration,
  iso,
  reasons,
  sorted,
  states,
  typeOf,
  type Run,
  type Store,
} from "@/lib/task-demo";
export function Badge({ status }: { status: number }) {
  return (
    <span className={"tc-badge s" + status}>
      <i />
      {states[status]}
    </span>
  );
}
export function Bars({ runs, open }: { runs: Run[]; open: (r: Run) => void }) {
  const recent = runs.slice(0, 16).reverse();
  return (
    <div className="tc-bars">
      {Array.from({ length: 16 - recent.length }, (_, i) => (
        <i key={i} />
      ))}
      {recent.map((r) => {
        const text = `${date(r.time)} МСК · ${duration(r)} · ${states[r.status]}`;
        return (
          <Tooltip key={r.id}>
            <TooltipTrigger
              className={"s" + r.status}
              aria-label={text}
              onClick={() => open(r)}
            />
            <TooltipContent>{text}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
export function RunInfo({ r }: { r: Run }) {
  const k = typeOf(r.type),
    [more, M] = useState(false);
  return (
    <>
      <Badge status={r.status} />
      <h3>{r.name}</h3>
      <dl className="tc-facts">
        {Object.entries({
          "Начало (МСК)": r.status === 0 ? "Ожидает" : date(r.time),
          "Завершение (МСК)": r.end ? date(r.end) : "—",
          Длительность: duration(r),
          "Период данных": r.range,
          Причина: reasons[r.reason],
          Исполнитель: r.executor,
          ...r.params,
          Ошибки: r.error || "Нет",
          Предупреждения: r.warning || "Нет",
        }).map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      <div className="tc-box">
        <small>Результат</small>
        <b>
          {[2, 3].includes(r.status)
            ? `${k.unit}: ${r.count}`
            : "Нет завершённого результата"}
        </b>
        {[2, 3].includes(r.status) && (
          <Button variant="outline" onClick={() => M(!more)}>
            {more ? "Скрыть разбивку" : "Подробные результаты"}
          </Button>
        )}
        {more && (
          <dl className="tc-facts">
            {["Пакет 01", "Пакет 02"].map((n, i) => (
              <div key={n}>
                <dt>
                  {n} · {k.unit}
                </dt>
                <dd>{i ? Math.floor(r.count / 2) : Math.ceil(r.count / 2)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </>
  );
}
export function RunRows({
  runs,
  open,
  result = false,
}: {
  runs: Run[];
  open: (r: Run) => void;
  result?: boolean;
}) {
  return (
    <div className="tc-runrows">
      {runs.length ? (
        runs.map((r) => (
          <button className="tc-choice" key={r.id} onClick={() => open(r)}>
            <span>
              <b>{result ? `${typeOf(r.type).unit}: ${r.count}` : r.name}</b>
              <small>
                {date(r.time)} МСК · {reasons[r.reason]} · {duration(r)}
              </small>
            </span>
            <Badge status={r.status} />
            <ChevronRight size={14} />
          </button>
        ))
      ) : (
        <div className="tc-empty">Нет записей для выбранных условий.</div>
      )}
    </div>
  );
}
export function Journal({ s, open }: { s: Store; open: (r: Run) => void }) {
  const [f, F] = useState<Record<string, string>>({}),
    [page, P] = useState(0);
  const set = (k: string, v: string) => {
    F({ ...f, [k]: v });
    P(0);
  };
  const names = new Map([
    ...s.runs.map((r) => [r.task, r.name] as const),
    ...s.jobs.map((j) => [j.id, j.name] as const),
  ]);
  const list = sorted(s.runs).filter((r) => {
    const d = iso(r.time + 10800000);
    return (
      (!f.job || f.job === r.task) &&
      (!f.cat || f.cat === cats[typeOf(r.type).cat]) &&
      (!f.status || f.status === states[r.status]) &&
      (!f.reason || f.reason === reasons[r.reason]) &&
      (!f.from || d >= f.from) &&
      (!f.to || d <= f.to)
    );
  });
  const pages = Math.max(1, Math.ceil(list.length / 12)),
    index = Math.min(page, pages - 1);
  return (
    <section className="tc-panel">
      <div className="tc-panel-head">
        <h2>Журнал запусков</h2>
        <span className="tc-counter">{list.length}</span>
      </div>
      <div className="tc-filters">
        {[
          ["job", "Задача", Array.from(names.entries())],
          ["cat", "Категория", cats],
          ["status", "Статус", states],
          ["reason", "Причина", reasons],
        ].map(([k, label, opts]) => (
          <label key={String(k)}>
            {String(label)}
            <select
              value={f[String(k)] || ""}
              onChange={(e) => set(String(k), e.target.value)}
            >
              <option value="">Все</option>
              {(opts as (string | string[])[]).map((x) => {
                const [v, n] = typeof x === "string" ? [x, x] : x;
                return (
                  <option value={v} key={v}>
                    {n}
                  </option>
                );
              })}
            </select>
          </label>
        ))}
        {[
          ["from", "С даты"],
          ["to", "По дату"],
        ].map(([k, n]) => (
          <label key={k}>
            {n}
            <input
              type="date"
              value={f[k] || ""}
              min={k === "to" ? f.from : undefined}
              max={k === "from" ? f.to : undefined}
              onChange={(e) => set(k, e.target.value)}
            />
          </label>
        ))}
        <Button
          variant="ghost"
          onClick={() => {
            F({});
            P(0);
          }}
        >
          Сбросить
        </Button>
      </div>
      <RunRows runs={list.slice(index * 12, index * 12 + 12)} open={open} />
      <div className="tc-pager">
        <span>
          Страница {index + 1} из {pages}
        </span>
        <Button
          aria-label="Предыдущая страница"
          variant="outline"
          disabled={!index}
          onClick={() => P(index - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          aria-label="Следующая страница"
          variant="outline"
          disabled={index + 1 >= pages}
          onClick={() => P(index + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </section>
  );
}
