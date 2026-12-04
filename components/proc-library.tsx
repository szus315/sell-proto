"use client";
import { useState } from "react";
import { ArrowUpDown, Check, SlidersHorizontal } from "lucide-react";
import {
  Item,
  Kit,
  Order,
  Params,
  suppliers,
  cats,
  allocations,
  indexItems,
  kitCost,
  fmt,
  rub,
  yuan,
  date,
  calc,
  orderNo,
} from "@/lib/procurement";
import {
  Grid,
  Identity,
  Modal,
  Filter,
  SearchBox,
  Field,
  Num,
  Sel,
  Empty,
} from "./proc-ui";
export { ItemEditor, KitEditor } from "./proc-editors";
export function Library({
  tab,
  items,
  kits,
  orders,
  rate,
  editKit,
  editItem,
  openOrder,
}: {
  tab: number;
  items: Item[];
  kits: Kit[];
  orders: Order[];
  rate: number;
  editKit: (k: Kit) => void;
  editItem: (i: Item) => void;
  openOrder: (id: number) => void;
}) {
  const [q, Q] = useState(""),
    [cat, C] = useState(""),
    [filter, F] = useState(""),
    [sort, S] = useState(false),
    [supplier, U] = useState("");
  const ids = indexItems(items),
    ks = kits.filter(
      (k) =>
        (k.name + k.sku).toLowerCase().includes(q.toLowerCase()) &&
        (!cat || k.cat === cat) &&
        (!filter || (filter === "Связанные") === !!k.links.length),
    ),
    its = items.filter(
      (i) =>
        (i.name + i.sku).toLowerCase().includes(q.toLowerCase()) &&
        (!cat || i.cat === cat) &&
        (!filter || i.offers[i.def].supplier === filter),
    ),
    ss = suppliers.filter((s) => s.toLowerCase().includes(q.toLowerCase()));
  if (sort) {
    ks.sort((a, b) => a.name.localeCompare(b.name));
    its.sort((a, b) => a.name.localeCompare(b.name));
    ss.sort();
  }
  const hist = orders
      .filter((o) => o.status !== "Черновик" && o.status !== "Отменена")
      .map((o) => ({ o, c: calc(o) })),
    related = (s: string) =>
      hist.filter(({ c }) => c.rows.some((r) => r.offer.supplier === s));
  return (
    <section className="pc-register">
      <div className="pc-section-title">
        <div className="pc-title-row">
          <h2>
            {
              [
                "",
                "Библиотека комплектов",
                "Закупочные позиции",
                "Реестр поставщиков",
              ][tab]
            }
          </h2>
          <span className="pc-count">
            {[0, ks.length, its.length, ss.length][tab]}
          </span>
        </div>
        <button className="pc-btn" onClick={() => S(!sort)}>
          <ArrowUpDown size={14} />
          {sort ? "По названию" : "По умолчанию"}
        </button>
      </div>
      <div className="pc-tools">
        <SearchBox
          value={q}
          onChange={Q}
          placeholder={tab === 3 ? "Поиск поставщика…" : undefined}
        />
        {tab < 3 && (
          <>
            <Filter
              label="Все категории"
              value={cat}
              change={C}
              options={tab === 1 ? [...new Set(kits.map((k) => k.cat))] : cats}
            />
            <Filter
              label={tab === 1 ? "Связь с магазином" : "Все поставщики"}
              value={filter}
              change={F}
              options={tab === 1 ? ["Связанные", "Без привязки"] : suppliers}
            />
          </>
        )}
      </div>
      {tab === 1 ? (
        <Grid
          heads={[
            "Название комплекта",
            "Товар магазина",
            "Состав",
            "Цена, CNY",
            "Цена, RUB",
            "Вес",
            "Посл. закупка",
            "Прибыль",
          ]}
        >
          {ks.map((k) => {
            const cost = kitCost(k, ids),
              h = hist.find(({ o }) => o.lines.some((l) => l.kit.id === k.id));
            return (
              <tr key={k.id}>
                <td>
                  <button onClick={() => editKit(k)}>
                    <Identity name={k.name} img={k.img} sub={k.sku} />
                  </button>
                </td>
                <td>{k.links.join(", ") || "Без привязки"}</td>
                <td>{k.parts.length}</td>
                <td>{yuan(cost)}</td>
                <td>{rub(cost * rate)}</td>
                <td>
                  {fmt(
                    k.parts.reduce((s, p) => s + p.n * ids[p.id].weight, 0),
                    1,
                  )}{" "}
                  г
                </td>
                <td>{h ? date(h.o.date) : "—"}</td>
                <td className="pc-positive">{rub(k.proceeds - cost * rate)}</td>
              </tr>
            );
          })}
        </Grid>
      ) : tab === 2 ? (
        <Grid
          heads={[
            "Закупочная позиция",
            "Категория",
            "Поставщик",
            "Цена",
            "Упаковка",
            "Вес",
            "Комплекты",
            "Посл. закупка",
          ]}
        >
          {its.map((i) => {
            const a = i.offers[i.def],
              h = hist.find(({ c }) => c.rows.some((r) => r.id === i.id));
            return (
              <tr key={i.id}>
                <td>
                  <button onClick={() => editItem(i)}>
                    <Identity name={i.name} img={i.img} sub={i.sku} />
                  </button>
                </td>
                <td>{i.cat}</td>
                <td>{a.supplier}</td>
                <td>{yuan(a.price)}</td>
                <td>{fmt(a.pack)} шт.</td>
                <td>{fmt(i.weight, 1)} г</td>
                <td>
                  {
                    kits.filter((k) => k.parts.some((p) => p.id === i.id))
                      .length
                  }
                </td>
                <td>{h ? date(h.o.date) : "—"}</td>
              </tr>
            );
          })}
        </Grid>
      ) : (
        <Grid
          heads={[
            "Поставщик / магазин 1688",
            "Позиций",
            "Закупок",
            "Последняя закупка",
            "Сумма закупок",
          ]}
        >
          {ss.map((s) => {
            const h = related(s);
            return (
              <tr key={s}>
                <td>
                  <button className="pc-link" onClick={() => U(s)}>
                    {s}
                  </button>
                </td>
                <td>
                  {
                    items.filter((i) => i.offers.some((o) => o.supplier === s))
                      .length
                  }
                </td>
                <td>{h.length}</td>
                <td>{h[0] ? date(h[0].o.date) : "—"}</td>
                <td>
                  {yuan(
                    h.reduce(
                      (t, { c }) =>
                        t +
                        c.rows
                          .filter((r) => r.offer.supplier === s)
                          .reduce((u, r) => u + r.cost, 0),
                      0,
                    ),
                  )}
                </td>
              </tr>
            );
          })}
        </Grid>
      )}
      {![0, ks.length, its.length, ss.length][tab] && <Empty />}
      {supplier && (
        <Modal title={supplier} close={() => U("")}>
          <p>
            Магазин 1688 ·{" "}
            <a
              className="pc-link"
              href={`https://${supplier.split(" ")[0].toLowerCase()}-demo.1688.com`}
              target="_blank"
              rel="noreferrer"
            >
              Открыть магазин
            </a>
          </p>
          <p>Контакт: менеджер Ли · чат 1688</p>
          <p className="pc-caption">
            Заметка: сверить варианты и наличие перед выкупом.
          </p>
          <h3>Каталог поставщика</h3>
          {items
            .filter((i) => i.offers.some((o) => o.supplier === supplier))
            .map((i) => (
              <button
                key={i.id}
                className="pc-link"
                onClick={() => {
                  U("");
                  editItem(i);
                }}
              >
                {i.name}
              </button>
            ))}
          <h3>История закупок</h3>
          {related(supplier).map(({ o }) => (
            <button
              className="pc-link"
              key={o.id}
              onClick={() => openOrder(o.id)}
            >
              {orderNo(o.id)} · {o.name}
            </button>
          ))}
        </Modal>
      )}
    </section>
  );
}
export function Parameters({
  params,
  save,
  order = false,
  locked = false,
}: {
  params: Params;
  save: (p: Params) => void;
  order?: boolean;
  locked?: boolean;
}) {
  const [v, V] = useState(params),
    [done, D] = useState(false);
  function set<K extends keyof Params>(k: K, n: Params[K]) {
    const next = { ...v, [k]: n };
    V(next);
    D(false);
    if (order) save(next);
  }
  return (
    <section className="pc-panel pc-padded pc-stack">
      <h2>{order ? "Параметры партии" : "Параметры закупки"}</h2>
      <fieldset disabled={locked} className="pc-stack">
        <div className="pc-form">
          {(
            [
              "rate",
              "shipping",
              "agent",
              "domestic",
              "transport",
              "other",
              "reserve",
            ] as const
          ).map((k, i) => (
            <Field
              key={k}
              label={
                [
                  "Курс CNY → RUB",
                  "Доставка за кг",
                  "Комиссия агента, %",
                  "Доставка по Китаю, ¥",
                  "Транспортная упаковка, ₽",
                  "Прочие расходы, ₽",
                  "Резерв упаковки, %",
                ][i]
              }
            >
              <Num
                label={k}
                min={k === "rate" ? 0.01 : 0}
                value={v[k]}
                onChange={(n) => set(k, n)}
              />
            </Field>
          ))}
          <Field label="Валюта доставки">
            <Sel
              label="Валюта"
              options={["RUB", "CNY"]}
              value={v.currency}
              onChange={(s) => set("currency", s)}
            />
          </Field>
          <Field label="Распределение расходов">
            <Sel
              label="Распределение расходов"
              options={allocations}
              value={v.allocation}
              onChange={(s) => set("allocation", s)}
            />
          </Field>
        </div>
        <h3>Шаблон заявки агенту</h3>
        <label className="pc-check">
          <input
            type="checkbox"
            checked={v.group}
            onChange={(e) => set("group", e.target.checked)}
          />
          Группировать по поставщику
        </label>
        <label className="pc-check">
          <input
            type="checkbox"
            checked={v.photos}
            onChange={(e) => set("photos", e.target.checked)}
          />
          Включать фотографии
        </label>
        {!order && (
          <div className="pc-actions">
            <button
              className="pc-primary"
              onClick={() => {
                save(v);
                D(true);
              }}
            >
              <Check size={14} />
              Сохранить настройки
            </button>
            <span role="status">
              {done ? "Сохранено в текущей сессии" : ""}
            </span>
          </div>
        )}
      </fieldset>
    </section>
  );
}
