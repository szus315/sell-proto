"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  Item,
  Kit,
  Order,
  Offer,
  Part,
  cats,
  roles,
  suppliers,
  markets,
  copy,
  fmt,
  rub,
  yuan,
  date,
  today,
  orderNo,
  indexItems,
  kitCost,
} from "@/lib/procurement";
import {
  Field,
  Grid,
  Modal,
  Identity,
  SaveBar,
  Num,
  Sel,
  SearchBox,
} from "./proc-ui";
const offer = (): Offer => ({
  supplier: suppliers[0],
  url: "",
  variant: "",
  zh: "",
  price: 0,
  pack: 1,
  min: 1,
  note: "",
  date: today(),
});
const newId = () => crypto.randomUUID();
function Upload({
  change,
  multi = false,
}: {
  change: (s: string) => void;
  multi?: boolean;
}) {
  return (
    <Field label={multi ? "Дополнительные фотографии" : "Загрузить фото"}>
      <input
        type="file"
        accept="image/*"
        multiple={multi}
        onChange={(e) =>
          Array.from(e.target.files || []).forEach((file) => {
            if (!file.type.startsWith("image/")) return;
            const r = new FileReader();
            r.onload = () => change(String(r.result));
            r.readAsDataURL(file);
          })
        }
      />
    </Field>
  );
}
function History({ orders }: { orders: Order[] }) {
  return (
    <details className="pc-detail">
      <summary>История закупок · {orders.length}</summary>
      {orders.length ? (
        orders.map((o) => (
          <p key={o.id}>
            {orderNo(o.id)} · {o.name} · {date(o.date)}
          </p>
        ))
      ) : (
        <p>Закупок пока нет</p>
      )}
    </details>
  );
}
export function ItemEditor({
  item,
  kits,
  orders,
  save,
  close,
}: {
  item: Item | null;
  kits: Kit[];
  orders: Order[];
  save: (x: Item) => void;
  close: () => void;
}) {
  const [v, V] = useState<Item>(() =>
      item
        ? copy(item)
        : {
            id: newId(),
            name: "",
            sku: "",
            cat: cats[0],
            type: "",
            img: "",
            photos: [],
            note: "",
            weight: 0,
            dims: [0, 0, 0],
            offers: [offer()],
            def: 0,
            history: [],
          },
    ),
    [tab, T] = useState(0),
    [oi, O] = useState(v.def);
  function set<K extends keyof Item>(k: K, value: Item[K]) {
    V((x) => ({ ...x, [k]: value }));
  }
  const a = v.offers[oi];
  function off<K extends keyof Offer>(k: K, value: Offer[K]) {
    V((x) => ({
      ...x,
      offers: x.offers.map((o, i) =>
        i === oi ? { ...o, [k]: value, date: today() } : o,
      ),
    }));
  }
  const linked = kits.filter((k) => k.parts.some((p) => p.id === v.id));
  const purchase = orders.filter(
    (o) =>
      o.extra[v.id] ||
      o.lines.some((l) => l.kit.parts.some((p) => p.id === v.id)),
  );
  return (
    <Modal
      wide
      title={item ? "Карточка позиции" : "Новая позиция каталога"}
      desc="Каталог 1688 · Изменения не затрагивают ранее созданные партии."
      close={close}
    >
      <div className="pc-subtabs">
        {["Основное", "Предложения поставщиков", "История и связи"].map(
          (s, i) => (
            <button
              key={s}
              className={i === tab ? "active" : ""}
              onClick={() => T(i)}
            >
              {s}
            </button>
          ),
        )}
      </div>
      {tab === 0 ? (
        <>
          <div className="pc-form">
            {(["name", "sku", "type"] as const).map((k, i) => (
              <Field
                key={k}
                label={
                  ["Название позиции *", "Внутренний SKU", "Тип товара"][i]
                }
              >
                <input value={v[k]} onChange={(e) => set(k, e.target.value)} />
              </Field>
            ))}
            <Field label="Категория">
              <Sel
                label="Категория"
                value={v.cat}
                options={cats}
                onChange={(s) => set("cat", s)}
              />
            </Field>
            <Field label="Вес единицы, г">
              <Num
                label="Вес единицы"
                value={v.weight}
                onChange={(n) => set("weight", n)}
              />
            </Field>
            {v.dims.map((d, i) => (
              <Field
                key={i}
                label={["Длина, мм", "Ширина, мм", "Высота, мм"][i]}
              >
                <Num
                  label={["Длина", "Ширина", "Высота"][i]}
                  value={d}
                  onChange={(n) =>
                    set(
                      "dims",
                      v.dims.map((x, j) => (j === i ? n : x)),
                    )
                  }
                />
              </Field>
            ))}
          </div>
          <div className="pc-form">
            <Upload change={(s) => set("img", s)} />
            <Field label="Или URL изображения">
              <input
                type="url"
                value={v.img.startsWith("data:") ? "" : v.img}
                onChange={(e) => set("img", e.target.value)}
              />
            </Field>
            <Upload
              multi
              change={(s) => V((x) => ({ ...x, photos: [...x.photos, s] }))}
            />
          </div>
          <div className="pc-img-group">
            {[v.img, ...v.photos].filter(Boolean).map((x, i) => (
              <img src={x} key={i} alt="Фото позиции" />
            ))}
          </div>
          <Field label="Заметки">
            <textarea
              value={v.note}
              onChange={(e) => set("note", e.target.value)}
            />
          </Field>
        </>
      ) : tab === 1 ? (
        <>
          <div className="pc-actions">
            <select
              value={oi}
              aria-label="Предложение"
              onChange={(e) => O(+e.target.value)}
            >
              {v.offers.map((o, i) => (
                <option key={i} value={i}>
                  {o.supplier}
                  {i === v.def ? " · по умолчанию" : ""}
                </option>
              ))}
            </select>
            <button
              className="pc-btn"
              onClick={() => {
                set("offers", [...v.offers, offer()]);
                O(v.offers.length);
              }}
            >
              <Plus size={14} />
              Предложение
            </button>
            <label className="pc-check">
              <input
                type="radio"
                checked={v.def === oi}
                onChange={() => set("def", oi)}
              />
              По умолчанию
            </label>
          </div>
          <div className="pc-form">
            <Field label="Поставщик">
              <Sel
                label="Поставщик"
                options={suppliers}
                value={a.supplier}
                onChange={(s) => off("supplier", s)}
              />
            </Field>
            {(["url", "variant", "zh", "note"] as const).map((k, i) => (
              <Field
                key={k}
                label={
                  [
                    "Ссылка 1688",
                    "Точный вариант",
                    "Название на китайском",
                    "Комментарий агенту",
                  ][i]
                }
              >
                <input value={a[k]} onChange={(e) => off(k, e.target.value)} />
              </Field>
            ))}
            {(["price", "pack", "min"] as const).map((k, i) => (
              <Field
                key={k}
                label={
                  [
                    "Цена за единицу, CNY",
                    "Штук в упаковке",
                    "Минимальный заказ, шт.",
                  ][i]
                }
              >
                <Num
                  label={
                    k === "price"
                      ? "Цена"
                      : k === "pack"
                        ? "Упаковка"
                        : "Минимум"
                  }
                  value={a[k]}
                  min={i ? 1 : 0}
                  step={i ? "1" : "any"}
                  onChange={(n) => off(k, n)}
                />
              </Field>
            ))}
          </div>
          <div className="pc-tiers">
            <div className="pc-tiers-head">
              <h3>Оптовые цены</h3>
              <button
                className="pc-btn"
                onClick={() => {
                  const last = (a.tiers || []).at(-1);
                  off("tiers", [
                    ...(a.tiers || []),
                    {
                      from: last ? last.from * 2 : Math.max(a.min, 1000),
                      price: last ? last.price : a.price,
                    },
                  ]);
                }}
              >
                <Plus size={14} />
                Добавить порог
              </button>
            </div>
            {a.tiers?.length ? (
              <table className="pc-table pc-tiers-table">
                <thead>
                  <tr>
                    <th>От, шт.</th>
                    <th>Цена за единицу, CNY</th>
                    <th>Скидка</th>
                    <th>
                      <span className="sr-only">Действия</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="pc-tiers-base">
                    <td>{fmt(a.min)}</td>
                    <td>{yuan(a.price)}</td>
                    <td>Базовая</td>
                    <td />
                  </tr>
                  {a.tiers.map((t, ti) => (
                    <tr key={ti}>
                      <td>
                        <Num
                          label={`Порог ${ti + 1}, шт.`}
                          value={t.from}
                          min={1}
                          step="1"
                          onChange={(n) =>
                            off(
                              "tiers",
                              a.tiers!.map((x, j) =>
                                j === ti ? { ...x, from: n } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td>
                        <Num
                          label={`Цена порога ${ti + 1}`}
                          value={t.price}
                          min={0}
                          step="any"
                          onChange={(n) =>
                            off(
                              "tiers",
                              a.tiers!.map((x, j) =>
                                j === ti ? { ...x, price: n } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="pc-num">
                        {a.price > 0
                          ? `−${fmt(((a.price - t.price) / a.price) * 100, 1)}%`
                          : "—"}
                      </td>
                      <td>
                        <button
                          className="pc-icon"
                          aria-label={`Удалить порог ${ti + 1}`}
                          onClick={() =>
                            off(
                              "tiers",
                              a.tiers!.filter((_, j) => j !== ti),
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <small className="pc-caption">
                Например: от 2 000 шт. — ¥7,90. Цена применяется в закупке
                автоматически, когда количество к выкупу достигает порога.
              </small>
            )}
          </div>
          <small className="pc-caption">Обновлено: {date(a.date)}</small>
        </>
      ) : (
        <>
          <h3>История цен</h3>
          {v.history.map((h, i) => (
            <div className="pc-title-row" key={i}>
              {date(h.date)} <b>{yuan(h.price)}</b>
            </div>
          ))}
          <History orders={purchase} />
          <h3>Используется в комплектах</h3>
          <p>
            {linked.map((k) => k.name).join(" · ") ||
              "Нет связанных комплектов"}
          </p>
        </>
      )}
      <SaveBar
        close={close}
        disabled={!v.name.trim()}
        save={() => {
          const p = v.offers[v.def].price;
          save({
            ...v,
            name: v.name.trim(),
            history:
              v.history.at(-1)?.price === p
                ? v.history
                : [...v.history, { date: today(), price: p }],
          });
        }}
      />
    </Modal>
  );
}
export function KitEditor({
  kit,
  items,
  orders,
  rate,
  save,
  close,
  saveItem,
  local = false,
  readonly = false,
}: {
  kit: Kit | null;
  items: Item[];
  orders: Order[];
  rate: number;
  save: (v: Kit) => void;
  close: () => void;
  saveItem: (v: Item) => void;
  local?: boolean;
  readonly?: boolean;
}) {
  const [v, V] = useState<Kit>(() =>
      kit
        ? copy(kit)
        : {
            id: newId(),
            name: "",
            sku: "",
            cat: "Микроконтроллеры",
            img: "",
            note: "",
            links: [],
            proceeds: 0,
            parts: [],
          },
    ),
    [pick, P] = useState(false),
    [replace, R] = useState(-1),
    [q, Q] = useState(""),
    [newItem, N] = useState(false),
    [market, M] = useState(false),
    [mq, MQ] = useState("");
  const ids = indexItems(items),
    cost = kitCost(v, ids),
    weight = v.parts.reduce((s, p) => s + p.n * (ids[p.id]?.weight || 0), 0);
  function set<K extends keyof Kit>(k: K, value: Kit[K]) {
    V((x) => ({ ...x, [k]: value }));
  }
  function add(i: Item) {
    const part = { id: i.id, n: 1, role: roles[cats.indexOf(i.cat)] };
    V((x) => ({
      ...x,
      img: x.img || i.img,
      parts:
        replace < 0
          ? [...x.parts, part]
          : x.parts.map((p, j) => (j === replace ? part : p)),
    }));
    P(false);
    R(-1);
  }
  function upd(n: number, p: Partial<Part>) {
    set(
      "parts",
      v.parts.map((x, i) => (i === n ? { ...x, ...p } : x)),
    );
  }
  return (
    <Modal
      wide
      title={
        local
          ? "Спецификация партии"
          : kit
            ? "Спецификация комплекта"
            : "Создать комплект"
      }
      desc={
        local
          ? "Снимок состава. Каталог остаётся без изменений."
          : "Многоразовая спецификация готового товара."
      }
      close={close}
    >
      <fieldset disabled={readonly} className="pc-stack">
        <div className="pc-form">
          {(["name", "sku", "cat"] as const).map((k, i) => (
            <Field
              key={k}
              label={["Название комплекта *", "Внутренний SKU", "Категория"][i]}
            >
              <input value={v[k]} onChange={(e) => set(k, e.target.value)} />
            </Field>
          ))}
        </div>
        <details className="pc-detail">
          <summary>Фото и заметки</summary>
          <Upload change={(s) => set("img", s)} />
          <Field label="Заметки">
            <input
              value={v.note}
              onChange={(e) => set("note", e.target.value)}
            />
          </Field>
        </details>
        <div className="pc-actions">
          <button className="pc-btn" onClick={() => M(!market)}>
            Товары магазина · {v.links.length}
          </button>
          <small className="pc-caption">
            {v.links.join(", ") || "Без привязки к маркетплейсу"}
          </small>
        </div>
        {market && (
          <div className="pc-panel pc-padded pc-stack">
            <SearchBox
              value={mq}
              onChange={MQ}
              placeholder="Поиск товара магазина…"
            />
            {markets
              .filter((p) =>
                (p.name + p.id).toLowerCase().includes(mq.toLowerCase()),
              )
              .map((p) => (
                <label className="pc-check" key={p.id}>
                  <input
                    type="checkbox"
                    checked={v.links.includes(p.id)}
                    onChange={() => {
                      const links = v.links.includes(p.id)
                        ? v.links.filter((x) => x !== p.id)
                        : [...v.links, p.id];
                      V({
                        ...v,
                        links,
                        proceeds:
                          markets.find((x) => x.id === links[0])?.net ??
                          v.proceeds,
                      });
                    }}
                  />
                  {p.name} · {p.id}
                </label>
              ))}
          </div>
        )}
        <div className="pc-section-title">
          <h3>Состав комплекта</h3>
          <button
            className="pc-btn"
            onClick={() => {
              P(true);
              R(-1);
              Q("");
            }}
          >
            <Plus size={14} />
            Компонент
          </button>
        </div>
        <Grid
          heads={[
            "Позиция",
            "Роль",
            "Кол-во",
            "Поставщик",
            "Цена",
            "Стоимость",
            "Вес",
            "",
          ]}
        >
          {v.parts.map((p, i) => {
            const t = ids[p.id];
            if (!t) return null;
            const a = t.offers[t.def];
            return (
              <tr key={i}>
                <td>
                  <button
                    onClick={() => {
                      R(i);
                      P(true);
                      Q("");
                    }}
                    title="Заменить компонент"
                  >
                    <Identity name={t.name} img={t.img} sub={t.sku} />
                  </button>
                </td>
                <td>
                  <Sel
                    label="Роль компонента"
                    options={roles}
                    value={p.role}
                    onChange={(s) => upd(i, { role: s })}
                  />
                </td>
                <td>
                  <Num
                    label="Количество в комплекте"
                    value={p.n}
                    min={1}
                    step="1"
                    onChange={(n) => upd(i, { n })}
                  />
                </td>
                <td>{a.supplier}</td>
                <td>{yuan(a.price)}</td>
                <td>{yuan(a.price * p.n)}</td>
                <td>{fmt(t.weight * p.n, 1)} г</td>
                <td>
                  <button
                    className="pc-icon"
                    aria-label="Убрать компонент"
                    onClick={() =>
                      set(
                        "parts",
                        v.parts.filter((_, j) => i !== j),
                      )
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            );
          })}
        </Grid>
        <Field
          label={
            v.links.length
              ? "Поступления на единицу по экономике магазина, ₽"
              : "Ожидаемые поступления на единицу, ₽"
          }
        >
          <Num
            label="Поступления"
            value={v.proceeds}
            disabled={!!v.links.length}
            onChange={(n) => set("proceeds", n)}
          />
        </Field>
      </fieldset>
      <div className="pc-inline-stats">
        {[
          ["Стоимость", yuan(cost)],
          ["В рублях", rub(cost * rate)],
          ["Вес", fmt(weight, 1) + " г"],
          ["Прибыль", rub(v.proceeds - cost * rate)],
          [
            "ROI",
            fmt(
              cost ? ((v.proceeds - cost * rate) / (cost * rate)) * 100 : 0,
              1,
            ) + "%",
          ],
        ].map(([k, s]) => (
          <div key={k}>
            <small>{k}</small>
            <b>{s}</b>
          </div>
        ))}
      </div>
      <History
        orders={orders.filter((o) => o.lines.some((l) => l.kit.id === v.id))}
      />
      {!readonly && (
        <SaveBar
          close={close}
          disabled={!v.name.trim() || !v.parts.length}
          save={() => save(v)}
        />
      )}
      {pick && (
        <Modal title="Выбрать компонент" close={() => P(false)}>
          <SearchBox value={q} onChange={Q} />
          {items
            .filter((i) =>
              (i.name + i.sku).toLowerCase().includes(q.toLowerCase()),
            )
            .map((i) => (
              <button key={i.id} onClick={() => add(i)}>
                <Identity img={i.img} name={i.name} sub={i.sku} />
              </button>
            ))}
          <button className="pc-btn" onClick={() => N(true)}>
            Создать позицию каталога
          </button>
        </Modal>
      )}
      {newItem && (
        <ItemEditor
          item={null}
          kits={[v]}
          orders={orders}
          close={() => N(false)}
          save={(i) => {
            saveItem(i);
            N(false);
            add(i);
          }}
        />
      )}
    </Modal>
  );
}
