"use client";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { ChartContainer } from "./ui/chart";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import {
  Button,
  Menu,
  Metrics,
  Modal,
  Period,
  Status,
  Table,
  Title,
  fmt,
  rub,
} from "./primitives";
const products = [
    "Термос стальной 750 мл",
    "Органайзер для кухни",
    "Набор полотенец",
  ],
  prices = [2190, 1490, 1890],
  costs = [840, 580, 690];
export function Analytics() {
  const [per, P] = useState(1),
    [product, Q] = useState(0);
  const days = [1, 7, 28][per],
    price = prices[product],
    cost = costs[product],
    fees = Math.round(price * 0.17),
    delivery = 145,
    other = 85,
    unit = price - cost - fees - delivery - other;
  const data = Array.from({ length: per === 0 ? 8 : days }, (_, i) => {
      const q = [6, 9, 8, 12, 9, 16, 14, 12][(i + product) % 8];
      return {
        day: per === 0 ? `${8 + i * 2}:00` : `${29 - days + i} ноя`,
        rev: q * price,
        profit: q * unit,
        q,
      };
    }),
    units = data.reduce((a, b) => a + b.q, 0);
  return (
    <>
      <Title
        name="Экономика товаров"
        desc="Выручка, расходы и прибыль по каждому товару."
      />
      <div className="flow">
        <div className="toolbar">
          <select
            aria-label="Товар"
            value={product}
            onChange={(e) => Q(+e.target.value)}
          >
            {products.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <Period value={per} change={P} />
        </div>
        <Metrics
          items={[
            ["Выручка", rub(units * price)],
            [
              "Чистая прибыль",
              rub(units * unit),
              unit > 0 ? "good" : unit < 0 ? "bad" : "neutral",
            ],
            [
              "Маржа",
              ((100 * unit) / price).toFixed(1).replace(".", ",") + " %",
            ],
            ["Продано", fmt(units) + " шт."],
            ["Прибыль на единицу", rub(unit)],
          ]}
        />
        <div className="analysis-grid">
          <section className="panel padded">
            <h2>Динамика продаж</h2>
            <div className="legend">
              <span>Выручка</span>
              <span>Чистая прибыль</span>
            </div>
            <ChartContainer
              config={{
                rev: { color: "var(--chart-1)", label: "Выручка" },
                profit: { color: "var(--chart-2)", label: "Прибыль" },
              }}
              className="trend"
            >
              <LineChart
                data={data}
                accessibilityLayer
                title="Выручка и чистая прибыль за выбранный период"
              >
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis
                  width={42}
                  tickFormatter={(n) => n / 1000 + " т."}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    borderColor: "var(--border)",
                  }}
                  formatter={(v) => rub(Number(v))}
                />
                <Line
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="rev"
                  name="Выручка"
                  stroke="var(--color-rev)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="profit"
                  name="Чистая прибыль"
                  stroke="var(--color-profit)"
                  strokeDasharray="5 3"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
          </section>
          <section className="panel padded">
            <h2>Структура расходов</h2>
            {[cost, fees, delivery, other].map((v, i) => (
              <div className="expense" key={i}>
                <div className="between">
                  <span>
                    {["Себестоимость", "Комиссия", "Логистика", "Прочее"][i]}
                  </span>
                  <b>{rub(v * units)}</b>
                </div>
                <meter value={v} max={price - unit} />
              </div>
            ))}
          </section>
        </div>
        <h2>Юнит-экономика</h2>
        <div className="panel">
          <Table
            heads={["Показатель", "На единицу", "За период", "Доля выручки"]}
          >
            {[price, cost, fees, delivery, other, unit].map((v, i) => (
              <tr key={i}>
                <td>
                  {
                    [
                      "Цена реализации",
                      "Себестоимость",
                      "Комиссия площадки",
                      "Логистика",
                      "Прочие расходы",
                      "Чистая прибыль",
                    ][i]
                  }
                </td>
                <td>{rub(v)}</td>
                <td>{rub(v * units)}</td>
                <td>{((100 * v) / price).toFixed(1).replace(".", ",")} %</td>
              </tr>
            ))}
          </Table>
        </div>
      </div>
    </>
  );
}
const orders = Array.from({ length: 42 }, (_, i) => ({
  id: 842120 - i,
  product: products[i % 3],
  day: 28 - Math.floor(i / 3),
  status: ["Доставлен", "В обработке", "В пути", "Отменён"][i % 4],
  market: i % 3 ? "Ozon" : "Wildberries",
  units: 1 + (i % 3),
  sum: prices[i % 3] * (1 + (i % 3)),
}));
export function Orders() {
  const [q, Q] = useState(""),
    [st, S] = useState("Все статусы"),
    [d, D] = useState("За месяц"),
    [m, M] = useState("Все площадки"),
    [extra, F] = useState(false),
    [sort, A] = useState(false),
    [page, P] = useState(0),
    [sel, E] = useState<(typeof orders)[number] | null>(null);
  const rows = orders.filter(
    (r) =>
      (r.id + " " + r.product).toLowerCase().includes(q.toLowerCase()) &&
      (st === "Все статусы" || st === r.status) &&
      (m === "Все площадки" || m === r.market) &&
      r.day >= (d === "Сегодня" ? 28 : d === "За неделю" ? 22 : 1),
  );
  if (sort) rows.reverse();
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  return (
    <>
      <Title
        name="Заказы"
        desc="Заказы и отправления со всех торговых площадок."
      />
      <div className="toolbar filters">
        <label className="search">
          <Search size={15} />
          <input
            value={q}
            placeholder="Номер заказа или товар"
            aria-label="Поиск по заказам"
            onChange={(e) => {
              Q(e.target.value);
              P(0);
            }}
          />
        </label>
        <select
          aria-label="Статус заказа"
          value={st}
          onChange={(e) => {
            S(e.target.value);
            P(0);
          }}
        >
          {["Все статусы", "Доставлен", "В обработке", "В пути", "Отменён"].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
        <select
          aria-label="Период заказов"
          value={d}
          onChange={(e) => {
            D(e.target.value);
            P(0);
          }}
        >
          {["За месяц", "За неделю", "Сегодня"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <Button variant="outline" onClick={() => F(!extra)}>
          <SlidersHorizontal />
          Фильтры{m !== "Все площадки" ? " · 1" : ""}
        </Button>
        {extra && (
          <select
            aria-label="Маркетплейс"
            value={m}
            onChange={(e) => {
              M(e.target.value);
              P(0);
            }}
          >
            {["Все площадки", "Ozon", "Wildberries"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
      </div>
      <div className="section-title">
        <h2>
          Список заказов <span className="count">{rows.length}</span>
        </h2>
        <Button
          variant="ghost"
          onClick={() => {
            A(!sort);
            P(0);
          }}
        >
          <ArrowUpDown />
          {sort ? "Сначала старые" : "Сначала новые"}
        </Button>
      </div>
      <div className="panel">
        <Table
          heads={["Заказ", "Дата", "Товар", "Площадка", "Статус", "Сумма", ""]}
        >
          {rows.slice(page * 8, page * 8 + 8).map((r) => (
            <tr key={r.id}>
              <td>
                <button className="text-link mono" onClick={() => E(r)}>
                  № {r.id}
                </button>
              </td>
              <td>{r.day}.11.2026</td>
              <td>{r.product}</td>
              <td>{r.market}</td>
              <td>
                <Status
                  tone={
                    r.status === "Отменён"
                      ? "bad"
                      : r.status === "Доставлен"
                        ? "good"
                        : "warn"
                  }
                >
                  {r.status}
                </Status>
              </td>
              <td>{rub(r.sum)}</td>
              <td>
                <Menu options={[["Детали заказа", () => E(r)]]} />
              </td>
            </tr>
          ))}
        </Table>
        {!rows.length && (
          <div className="empty">
            Заказы не найдены. Измените фильтры поиска.
          </div>
        )}
        <div className="pagination">
          <small>Найдено: {rows.length}</small>
          <div className="row">
            <Button
              size="icon"
              variant="outline"
              aria-label="Предыдущая страница"
              disabled={!page}
              onClick={() => P(page - 1)}
            >
              <ChevronLeft />
            </Button>
            {page + 1} / {pages}
            <Button
              size="icon"
              variant="outline"
              aria-label="Следующая страница"
              disabled={page + 1 >= pages}
              onClick={() => P(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
      {sel && (
        <Modal title={"Заказ № " + sel.id} close={() => E(null)} sheet>
          <dl>
            {[
              ["Товар", sel.product],
              ["Количество", sel.units],
              ["Дата", sel.day + ".11.2026"],
              ["Статус", sel.status],
              ["Площадка", sel.market],
              ["Сумма", rub(sel.sum)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
    </>
  );
}
export function Extra({ page }: { page: string }) {
  return page === "dashboard" ? (
    <>
      <Title name="Дашборд" desc="Сводка демо-магазина за ноябрь 2026." />
      <Metrics
        items={[
          ["Заказы", fmt(orders.length)],
          ["Выручка", rub(orders.reduce((a, r) => a + r.sum, 0))],
          ["Площадки", "2"],
        ]}
      />
      <div className="section-title">
        <h2>Рабочие разделы</h2>
      </div>
      <div className="panel">
        {[
          ["orders", "Заказы"],
          ["analytics", "Экономика товаров"],
          ["operations", "Синхронизация данных"],
        ].map(([id, n]) => (
          <a className="list-link" href={"#" + id} key={id}>
            {n}
            <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
    </>
  ) : (
    <>
      <Title name="Закупки" desc="План пополнения запасов на складах." />
      <div className="panel">
        <Table
          heads={[
            "Поставка",
            "Товар",
            "Количество",
            "Закупочная стоимость",
            "Статус",
          ]}
        >
          {products.map((p, i) => (
            <tr key={p}>
              <td>ЗК-10{i + 1}</td>
              <td>{p}</td>
              <td>{(i + 2) * 30} шт.</td>
              <td>{rub(costs[i] * (i + 2) * 30)}</td>
              <td>
                <Status tone={i ? "good" : "warn"}>
                  {i ? "Согласована" : "На проверке"}
                </Status>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}
