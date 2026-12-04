"use client";
import { useState } from "react";
import { Check, LockKeyhole, ChevronRight, Search } from "lucide-react";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import {
  catalog,
  cats,
  periods,
  zones,
  services,
  typeOf,
  available,
  fullRange,
  iso,
  range,
  type Task,
  type Store,
  type Kind,
} from "@/lib/task-demo";
export function Readiness({ s }: { s: Store }) {
  return (
    <div className="tc-ready">
      {services.map((x) => (
        <span
          key={x}
          className={x === "Plugins" && !s.plugins ? "offline" : ""}
        >
          <i />
          {x}
          <span className="sr-only">
            {x === "Plugins" && !s.plugins ? " не подключён" : " готов"}
          </span>
        </span>
      ))}
    </div>
  );
}
export function Catalog({
  s,
  choose,
}: {
  s: Store;
  choose: (k: Kind) => void;
}) {
  const [q, Q] = useState("");
  return (
    <>
      <p className="tc-muted">
        Выберите готовый тип, затем задайте параметры и расписание.
      </p>
      <Readiness s={s} />
      <label className="tc-find">
        <Search size={14} />
        <input
          placeholder="Найти тип задачи…"
          aria-label="Найти тип задачи"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
      {cats.map((c, i) => {
        const ks = catalog.filter(
          (k) => k.cat === i && k.name.toLowerCase().includes(q.toLowerCase()),
        );
        return (
          !!ks.length && (
            <section key={c}>
              <h3 className="tc-label">{c}</h3>
              {ks.map((k) => (
                <button
                  key={k.id}
                  className="tc-choice"
                  disabled={k.builtin || !available(k, s)}
                  onClick={() => choose(k)}
                >
                  <span>
                    <b>{k.name}</b>
                    <small>{k.desc}</small>
                    <em>
                      {k.deps.join(" · ")} —{" "}
                      {k.builtin
                        ? "Встроена"
                        : available(k, s)
                          ? "Доступна"
                          : "Требуется Plugins"}
                    </em>
                  </span>
                  {k.builtin || !available(k, s) ? (
                    <LockKeyhole size={14} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
              ))}
            </section>
          )
        );
      })}
      {!catalog.some((k) => k.name.toLowerCase().includes(q.toLowerCase())) && (
        <p>Типы не найдены.</p>
      )}
    </>
  );
}
export function SettingsForm({
  j,
  s,
  onSave,
  create,
}: {
  j: Task;
  s: Store;
  onSave: (j: Task) => void;
  create?: boolean;
}) {
  const [d, D] = useState(j);
  const k = typeOf(j.type);
  return (
    <form
      className="tc-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return;
        onSave({
          ...d,
          name: d.name.trim(),
          next:
            d.auto && (j.minutes !== d.minutes || !j.auto)
              ? s.now + d.minutes * 60000
              : d.next,
        });
      }}
    >
      <p className="tc-muted">{k.desc}</p>
      <label>
        Название
        <input
          required
          maxLength={90}
          pattern=".*\S.*"
          value={d.name}
          onChange={(e) => D({ ...d, name: e.target.value })}
        />
      </label>
      <div className="tc-switch">
        <div>
          <b>Автоматический запуск</b>
          <small>
            {d.auto
              ? "Выполняется по расписанию"
              : "Доступен только ручной запуск"}
          </small>
        </div>
        <Switch
          aria-label="Автоматический запуск"
          checked={d.auto}
          onCheckedChange={(auto) => D({ ...d, auto })}
        />
      </div>
      <div className="tc-pair">
        <label>
          Периодичность
          <select
            disabled={!d.auto}
            value={d.minutes}
            onChange={(e) => D({ ...d, minutes: +e.target.value })}
          >
            {Object.entries(periods).map(([v, n]) => (
              <option value={v} key={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Часовой пояс
          <select
            value={d.zone}
            onChange={(e) => D({ ...d, zone: e.target.value })}
          >
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
      </div>
      <h3 className="tc-label">Параметры задачи</h3>
      {k.fields.map((f) => {
        const numeric = /дней|Глубина/.test(f);
        return (
          <label key={f}>
            {f}
            <input
              required
              type={numeric ? "number" : "text"}
              min={numeric ? 1 : undefined}
              max={numeric ? 3650 : undefined}
              value={d.params[f]}
              onChange={(e) =>
                D({ ...d, params: { ...d.params, [f]: e.target.value } })
              }
            />
          </label>
        );
      })}
      <h3 className="tc-label">Интеграции</h3>
      <Readiness s={s} />
      <small>Необходимы: {k.deps.join(", ")}</small>
      <Button type="submit" disabled={!!create && !available(k, s)}>
        <Check />
        {create ? "Создать задачу" : "Сохранить изменения"}
      </Button>
    </form>
  );
}
export function Manual({
  s,
  j,
  submit,
}: {
  s: Store;
  j: Task;
  submit: (period: string) => void;
}) {
  const [mode, M] = useState("Настройки задачи"),
    [p, P] = useState("7"),
    [from, F] = useState(iso(s.now)),
    [to, T] = useState(iso(s.now));
  const k = typeOf(j.type),
    sync = k.cat === 0,
    period =
      mode === "Вся история"
        ? fullRange(j, s.now)
        : mode === "Выбранный период"
          ? p === "custom"
            ? `${from} — ${to}`
            : range(s.now, +p)
          : range(s.now, Number(j.params["Период загрузки, дней"] || 1));
  return (
    <form
      className="tc-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit(period);
      }}
    >
      <h3>{j.name}</h3>
      {sync && (
        <label>
          Объём загрузки
          <select value={mode} onChange={(e) => M(e.target.value)}>
            {["Настройки задачи", "Выбранный период", "Вся история"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
      )}
      {mode === "Выбранный период" && (
        <label>
          Период
          <select value={p} onChange={(e) => P(e.target.value)}>
            {["7", "30", "90", "365", "custom"].map((x) => (
              <option key={x} value={x}>
                {x === "custom"
                  ? "Свой период"
                  : x === "365"
                    ? "Год"
                    : `${x} дней`}
              </option>
            ))}
          </select>
        </label>
      )}
      {mode === "Выбранный период" && p === "custom" && (
        <div className="tc-pair">
          <label>
            С даты
            <input
              required
              type="date"
              max={to}
              value={from}
              onChange={(e) => F(e.target.value)}
            />
          </label>
          <label>
            По дату
            <input
              required
              type="date"
              min={from}
              max={iso(s.now)}
              value={to}
              onChange={(e) => T(e.target.value)}
            />
          </label>
        </div>
      )}
      <div className="tc-box">
        <small>
          {mode === "Вся история"
            ? "Максимально доступная история"
            : "Обрабатываемые данные"}
        </small>
        <b>{period}</b>
      </div>
      <p className="tc-muted">Ручной запуск не изменит расписание задачи.</p>
      <Button disabled={!available(k, s)} type="submit">
        Запустить задачу
      </Button>
    </form>
  );
}
