"use client";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./task-runs";
import { Readiness } from "./task-forms";
import {
  fullRange,
  sorted,
  typeOf,
  type Store,
  type Run,
} from "@/lib/task-demo";
import { launch, pick, plugins } from "@/lib/task-session";
export function ImportView({
  s,
  stores,
  add,
  open,
}: {
  s: Store;
  stores: Store[];
  add: () => void;
  open: (r: Run) => void;
}) {
  const sources = s.jobs
    .filter((j) => typeOf(j.type).cat === 0)
    .map((j) => ({
      j,
      r: sorted(
        s.runs.filter((r) => r.task === j.id && [2, 3].includes(r.reason)),
      )[0],
    }));
  const done = sources.filter((x) => x.r?.status === 2).length;
  return (
    <div className="tc-stack">
      <section className="tc-panel tc-import">
        <div className="tc-between">
          <div>
            <h2>Первоначальная синхронизация</h2>
            <p className="tc-muted">
              Максимально доступная история по каждому источнику.
            </p>
          </div>
          <Button variant="outline" onClick={add}>
            <Plus />
            Подключить демо-магазин
          </Button>
        </div>
        <label>
          Магазин
          <select value={s.id} onChange={(e) => pick(e.target.value)}>
            {stores.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <div className="tc-between">
          <b>Загружено источников</b>
          <b>
            {done} / {sources.length}
          </b>
        </div>
        <progress value={done} max={sources.length} />
        {sources.map(({ j, r }) => (
          <div className="tc-source" key={j.id}>
            <div>
              <b>{j.name}</b>
              <small>{r?.error || r?.range || "Ожидает загрузки"}</small>
            </div>
            {r && (
              <button onClick={() => open(r)}>
                <Badge status={r.status} />
              </button>
            )}
            {r?.status === 4 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => launch(s.id, j, fullRange(j, s.now), 3)}
              >
                <RefreshCw />
                Повторить
              </Button>
            )}
          </div>
        ))}
      </section>
      <section className="tc-panel tc-import">
        <h2>Готовность интеграций</h2>
        <Readiness s={s} />
        <Button variant="outline" onClick={() => plugins(s.id)}>
          {s.plugins ? "Отключить" : "Подключить"} Plugins в демо
        </Button>
      </section>
    </div>
  );
}
