"use client";
import { useEffect, useState } from "react";
import {
  Layers3,
  Wallet,
  TrendingUp,
  Truck,
  ListFilter,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  SlidersHorizontal,
  Package,
  ArrowUpRight,
} from "lucide-react";
import {
  Order,
  calc,
  fmt,
  rub,
  date,
  statuses,
  orderNo,
  img,
} from "@/lib/procurement";
import {
  Badge,
  Empty,
  Filter,
  Identity,
  Menu,
  Modal,
  SearchBox,
} from "./proc-ui";
import { BarChart, Bar, LineChart, Line } from "recharts";
export function Register({
  orders,
  open,
  action,
}: {
  orders: Order[];
  open: (id: number) => void;
  action: (a: string, o: Order) => void;
}) {
  const [q, Q] = useState(""),
    [st, S] = useState(""),
    [month, M] = useState(""),
    [page, P] = useState(1),
    [ascending, A] = useState(false),
    [cols, C] = useState(false),
    [hidden, H] = useState<string[]>([]);
  useEffect(() => {
    if (window.matchMedia("(max-width: 1000px)").matches) H(["Единицы", "Вес"]);
  }, []);
  const all = orders.map((o) => ({ o, c: calc(o) })),
    active = all.filter(({ o }) => statuses.indexOf(o.status) < 6),
    profit = active.reduce((s, r) => s + r.c.profit, 0),
    budget = active.reduce((s, r) => s + r.c.budget, 0),
    transit = active.filter((r) => r.o.status === statuses[4]);
  const metric = [
    {
      label: "Активные партии",
      val: fmt(active.length),
      sub: `из ${orders.length} партий`,
      I: Package,
      type: "bar",
    },
    {
      label: "Бюджет закупок",
      val: rub(budget),
      sub: "по активным партиям",
      I: Wallet,
      type: "line",
    },
    {
      label: "Ожидаемая прибыль",
      val: rub(profit),
      sub: "после всех расходов",
      I: TrendingUp,
      type: "profit",
    },
    {
      label: "В пути",
      val: fmt(transit.length),
      sub: `${fmt(
        transit.reduce((s, r) => s + r.c.weight, 0),
        1,
      )} кг груза`,
      I: Truck,
      type: "bar",
    },
  ];
  const rows = all
    .filter(
      ({ o }) =>
        (!st || o.status === st) &&
        (!month || date(o.date).includes(month)) &&
        (o.name + " " + orderNo(o.id)).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => (ascending ? 1 : -1) * (a.o.id - b.o.id));
  const limit = 8,
    pages = Math.max(1, Math.ceil(rows.length / limit)),
    p = Math.min(page, pages);
  const colsAll = [
    "Дата",
    "Комплекты",
    "Единицы",
    "Бюджет",
    "Вес",
    "Прибыль",
    "ROI",
  ];
  const graph = all
    .slice()
    .reverse()
    .map((r) => ({
      budget: r.c.budget,
      profit: r.c.profit,
      qty: r.c.qty,
      weight: r.c.weight,
    }));
  return (
    <>
      <div className="pc-metrics">
        {metric.map(({ label, val, sub, I, type }, i) => (
          <div className={"pc-stat metric-" + i} key={label}>
            <div className="pc-stat-label">
              <I size={16} />
              {label}
            </div>
            <strong>{val}</strong>
            <div className="pc-stat-foot">
              <small>{sub}</small>
              <span aria-hidden="true">
                {type === "bar" ? (
                  <BarChart
                    width={40}
                    height={20}
                    data={graph}
                    margin={{ top: 1, right: 0, bottom: 0, left: 0 }}
                  >
                    <Bar
                      dataKey={i === 0 ? "qty" : "weight"}
                      fill="currentColor"
                      radius={[1, 1, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <LineChart
                    width={40}
                    height={20}
                    data={graph}
                    margin={{ top: 1, right: 0, bottom: 1, left: 0 }}
                  >
                    <Line
                      dataKey={i === 1 ? "budget" : "profit"}
                      dot={false}
                      stroke="currentColor"
                      strokeWidth={1.6}
                      isAnimationActive={false}
                    />
                  </LineChart>
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
      <section className="pc-register">
        <div className="pc-section-title">
          <div className="pc-title-row">
            <h2>Реестр партий</h2>
            <span className="pc-count">{orders.length}</span>
          </div>
          <button
            className="pc-icon"
            title="Настроить столбцы"
            aria-label="Настроить столбцы"
            onClick={() => C(true)}
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
        <div className="pc-tools">
          <SearchBox
            value={q}
            onChange={(s) => {
              Q(s);
              P(1);
            }}
            placeholder="Поиск по названию или номеру…"
          />
          <Filter
            label="Все статусы"
            value={st}
            options={statuses}
            change={(s) => {
              S(s);
              P(1);
            }}
            icon={<ListFilter size={15} />}
          />
          <Filter
            label="Весь период"
            value={month}
            options={[
              ...new Set(
                orders.map((o) => date(o.date).split(" ").slice(1).join(" ")),
              ),
            ]}
            change={(s) => {
              M(s);
              P(1);
            }}
            icon={<CalendarDays size={15} />}
          />
        </div>
        <div className="pc-scroll">
          <table className="pc-grid pc-orders">
            <thead>
              <tr>
                <th>
                  <button onClick={() => A(!ascending)}>
                    Название партии <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>Статус</th>
                {colsAll
                  .filter((c) => !hidden.includes(c))
                  .map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.slice((p - 1) * limit, p * limit).map(({ o, c }) => (
                <tr key={o.id}>
                  <td>
                    <button onClick={() => open(o.id)} className="pc-open">
                      <Identity
                        name={o.name}
                        sub={orderNo(o.id)}
                        img={o.extra.i15 ? img(5) : o.lines[0]?.kit.img}
                      />
                    </button>
                  </td>
                  <td>
                    <Badge s={o.status} />
                  </td>
                  {[
                    date(o.date),
                    fmt(o.lines.length),
                    fmt(c.qty),
                    rub(c.budget),
                    fmt(c.weight, 1) + " кг",
                    rub(c.profit),
                    fmt(c.roi, 1) + "%",
                  ].map(
                    (v, i) =>
                      !hidden.includes(colsAll[i]) && (
                        <td
                          className={
                            (i === 5 || i === 6
                              ? c.profit < 0
                                ? "bad "
                                : "pc-positive "
                              : "") + (i === 0 ? "pc-muted" : "")
                          }
                          key={i}
                        >
                          {v}
                        </td>
                      ),
                  )}
                  <td>
                    <Menu
                      label={"Действия: " + o.name}
                      options={[
                        ["Открыть", () => open(o.id)],
                        ["Дублировать", () => action("copy", o)],
                        ...(o.status === statuses[0]
                          ? ([
                              ["Переименовать", () => action("rename", o)],
                              ["Удалить", () => action("delete", o)],
                            ] as [string, () => void][])
                          : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <Empty />}
        <div className="pc-pager">
          <small>
            Показано {rows.length ? (p - 1) * limit + 1 : 0}–
            {Math.min(p * limit, rows.length)} из {rows.length} партий
          </small>
          <div>
            <button
              aria-label="Предыдущая страница"
              disabled={p === 1}
              onClick={() => P(p - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                className={p === i + 1 ? "active" : ""}
                onClick={() => P(i + 1)}
              >
                {i + 1}
              </button>
            ))}
            <button
              aria-label="Следующая страница"
              disabled={p === pages}
              onClick={() => P(p + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>
      {cols && (
        <Modal title="Столбцы реестра" close={() => C(false)}>
          {colsAll.map((c) => (
            <label key={c} className="pc-check">
              <input
                type="checkbox"
                checked={!hidden.includes(c)}
                onChange={() =>
                  H(
                    hidden.includes(c)
                      ? hidden.filter((x) => x !== c)
                      : [...hidden, c],
                  )
                }
              />
              {c}
            </label>
          ))}
        </Modal>
      )}
    </>
  );
}
