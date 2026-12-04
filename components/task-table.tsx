"use client";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCheck,
  Clock3,
  Database,
  Ellipsis,
  Eye,
  FileSpreadsheet,
  Layers3,
  ListChecks,
  Megaphone,
  Package,
  Play,
  RefreshCw,
  Search,
  ShoppingBag,
  Undo2,
  Wallet,
  Wrench,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "./ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuGroup,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import { Bars, Badge } from "./task-runs";
import {
  cats,
  periods,
  date,
  sorted,
  typeOf,
  available,
  day,
  type Task,
  type Run,
  type Store,
} from "@/lib/task-demo";
const icons = [RefreshCw, Eye, BarChart3, Wrench],
  rowIcons: Record<string, typeof Boxes> = {
    "sync.fbo": Package,
    "sync.fbs": ShoppingBag,
    "sync.finance": Wallet,
    "sync.ads": Megaphone,
    "sync.returns": Undo2,
    "sync.catalog": Layers3,
    "sync.stock": Boxes,
    "analytics.economy": BarChart3,
    "analytics.reconcile": CheckCheck,
    "system.backup": Database,
  };
export function TaskTable({
  s,
  edit,
  play,
  detail,
  del,
}: {
  s: Store;
  edit: (j: Task) => void;
  play: (j: Task) => void;
  detail: (r: Run) => void;
  del: (j: Task) => void;
}) {
  const [cat, C] = useState(-1),
    [q, Q] = useState(""),
    [filter, F] = useState("all");
  const list = s.jobs.filter(
    (j) =>
      (cat === -1 || typeOf(j.type).cat === cat) &&
      (j.name + " " + j.type).toLowerCase().includes(q.trim().toLowerCase()) &&
      (filter === "all" || (filter === "auto") === j.auto),
  );
  return (
    <>
      <div className="tc-caption">
        <span>Категории задач</span>
        <button aria-pressed={cat === -1} onClick={() => C(-1)}>
          Все категории <span>/{String(cats.length).padStart(2, "0")}</span>
        </button>
      </div>
      <div className="tc-categories">
        {cats.map((c, i) => {
          const I = icons[i],
            count = s.jobs.filter((j) => typeOf(j.type).cat === i).length;
          return (
            <button
              className={"tc-cat c" + i}
              aria-pressed={cat === i}
              key={c}
              onClick={() => C(cat === i ? -1 : i)}
            >
              <span className="tc-cat-top">
                <span className="tc-glyph">
                  <I size={17} />
                </span>
                <ArrowUpRight size={13} />
              </span>
              <strong>{String(count).padStart(2, "0")}</strong>
              <b>{c}</b>
            </button>
          );
        })}
      </div>
      <section className="tc-panel">
        <div className="tc-panel-head">
          <ListChecks size={17} />
          <h2>Список задач</h2>
          <span className="tc-counter">{list.length}</span>
          <div className="tc-tools">
            <label className="tc-find">
              <Search size={14} />
              <input
                aria-label="Поиск задач"
                placeholder="Найти задачу…"
                value={q}
                onChange={(e) => Q(e.target.value)}
              />
            </label>
            <select
              aria-label="Фильтр расписания"
              value={filter}
              onChange={(e) => F(e.target.value)}
            >
              <option value="all">Все расписания</option>
              <option value="auto">Активные</option>
              <option value="off">Вручную</option>
            </select>
          </div>
        </div>
        <Table className="tc-table">
          <TableHeader>
            <TableRow>
              {[
                "Задача",
                "Расписание",
                "Последний запуск",
                "Успешный",
                "Следующий",
                "История · 16",
                "Действия",
              ].map((t, i) => (
                <TableHead key={t} className={"col" + i}>
                  {t}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((j) => {
              const k = typeOf(j.type),
                rs = sorted(s.runs.filter((r) => r.task === j.id)),
                last = rs[0],
                ok = rs.find((r) => r.status === 2),
                I = rowIcons[j.type] || icons[k.cat],
                stale =
                  j.auto &&
                  !!last &&
                  (!ok ||
                    s.now - ok.time > Math.max(day, 2 * j.minutes * 60000));
              return (
                <TableRow key={j.id}>
                  <TableCell>
                    <button className="tc-name" onClick={() => edit(j)}>
                      <span className="tc-job-icon">
                        <I size={16} />
                      </span>
                      <span>
                        <b>{j.name}</b>
                        <small>{j.type}</small>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="tc-inline">
                      <Clock3 size={12} />
                      {j.auto ? periods[j.minutes] : "Вручную"}
                    </span>
                    <small>{j.auto ? "Активно" : "Выключено"}</small>
                    <small className="tc-compact">
                      Далее: {j.auto ? date(j.next) : "—"}
                    </small>
                  </TableCell>
                  <TableCell>
                    {last ? (
                      <>
                        <Badge status={last.status} />
                        <small>{date(last.time)}</small>
                      </>
                    ) : (
                      "Не запускалась"
                    )}
                    {stale && (
                      <small className="tc-warn">Давно без успеха</small>
                    )}
                    <small className="tc-compact">
                      Успех: {ok ? date(ok.time) : "—"}
                    </small>
                  </TableCell>
                  <TableCell className="col3">
                    {ok ? date(ok.time) : "—"}
                  </TableCell>
                  <TableCell className="col4">
                    {j.auto ? date(j.next) : "—"}
                  </TableCell>
                  <TableCell>
                    <Bars runs={rs} open={detail} />
                  </TableCell>
                  <TableCell>
                    <div className="tc-actions">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        disabled={!available(k, s)}
                        aria-label={"Запустить: " + j.name}
                        onClick={() => play(j)}
                      >
                        <Play />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              aria-label={"Действия: " + j.name}
                              size="icon-sm"
                              variant="ghost"
                            />
                          }
                        >
                          <Ellipsis />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => edit(j)}>
                              Открыть задачу
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={k.builtin}
                              onClick={() => del(j)}
                            >
                              {k.builtin
                                ? "Встроенную нельзя удалить"
                                : "Удалить задачу"}
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {!list.length && (
          <div className="tc-empty">
            Задачи не найдены.{" "}
            <Button
              variant="link"
              onClick={() => {
                C(-1);
                Q("");
                F("all");
              }}
            >
              Сбросить фильтры
            </Button>
          </div>
        )}
        <div className="tc-foot">
          <span>
            Показано {list.length} из {s.jobs.length}
          </span>
          <span>
            <Activity size={13} /> Последние 16 запусков · время МСК
          </span>
        </div>
      </section>
    </>
  );
}
