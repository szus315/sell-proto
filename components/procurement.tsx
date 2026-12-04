"use client";
import { useState } from "react";
import {
  Boxes,
  Package,
  BookOpen,
  Store,
  Settings2,
  Plus,
  Warehouse,
  Layers3,
} from "lucide-react";
import {
  Order,
  Kit,
  Item,
  initialOrders,
  initialKits,
  initialItems,
  defaults,
  empty,
  copy,
  statuses,
  orderNo,
  indexItems,
} from "@/lib/procurement";
import { Register } from "./proc-register";
import { Modal, Field, SaveBar, TextForm } from "./proc-ui";
import { Library, ItemEditor, KitEditor, Parameters } from "./proc-library";
import { Office } from "./proc-office";
import "./procurement.css";
const sections = [
    "Партии",
    "Комплекты",
    "Каталог 1688",
    "Поставщики",
    "Настройки",
  ],
  icons = [Package, Layers3, BookOpen, Store, Settings2];
export function Procurement() {
  const [tab, T] = useState(0),
    [orders, O] = useState(initialOrders),
    [kits, K] = useState(initialKits),
    [items, I] = useState(initialItems),
    [settings, V] = useState(defaults),
    [id, ID] = useState(0),
    [mode, F] = useState(""),
    [target, G] = useState<Order | null>(null),
    [name, N] = useState(""),
    [from, R] = useState(""),
    [item, E] = useState<Item | null>(null),
    [kit, B] = useState<Kit | null>(null);
  const current = orders.find((o) => o.id === id);
  function update(o: Order) {
    O((v) => v.map((x) => (x.id === o.id ? o : x)));
  }
  function start(source?: Order) {
    G(source || null);
    N(source ? source.name + " · копия" : "");
    R(source ? String(source.id) : "");
    F("create");
  }
  function create() {
    const prev = orders.find((o) => String(o.id) === from),
      o = empty(
        Math.max(0, ...orders.map((o) => o.id)) + 1,
        name.trim(),
        settings,
        items,
      );
    if (prev) {
      o.lines = prev.lines.map((l) => ({
        kit: copy(kits.find((k) => k.id === l.kit.id) || l.kit),
        qty: l.qty,
      }));
      o.extra = copy(prev.extra);
    }
    O([o, ...orders]);
    F("");
    ID(o.id);
    T(0);
  }
  function act(a: string, o: Order) {
    if (a === "copy") {
      start(o);
      return;
    }
    G(o);
    F(a);
  }
  function saveItem(v: Item) {
    I(
      items.some((x) => x.id === v.id)
        ? items.map((x) => (x.id === v.id ? v : x))
        : [v, ...items],
    );
    E(null);
    if (mode === "item") F("");
  }
  function saveKit(v: Kit) {
    K([
      ...kits
        .filter((x) => x.id !== v.id)
        .map((k) => ({
          ...k,
          links: k.links.filter((l) => !v.links.includes(l)),
        })),
      v,
    ]);
    B(null);
    if (mode === "kit") F("");
  }
  const title = tab === 0 ? "Закупки" : sections[tab],
    desc = [
      "Планирование партий, выкуп и доставка товаров из Китая.",
      "Спецификации товаров, аксессуаров и упаковки.",
      "Закупочные позиции, варианты и предложения поставщиков.",
      "Партнёры по закупкам и история заказов.",
      "Параметры по умолчанию для новых закупок.",
    ];
  return (
    <div className="pc">
      {!current && (
        <div className="pc-heading">
          <div className="pc-heading-text">
            <div className="pc-title-row">
              <span className="pc-module-icon">
                <Warehouse size={21} />
              </span>
              <h1>{title}</h1>
            </div>
            <p>{desc[tab]}</p>
          </div>
          {tab < 3 && (
            <button
              className="pc-primary"
              onClick={() =>
                tab === 0 ? start() : F(tab === 1 ? "kit" : "item")
              }
            >
              <Plus size={16} />
              {["Создать закупку", "Создать комплект", "Создать позицию"][tab]}
            </button>
          )}
        </div>
      )}
      <div className="pc-tabs">
        {sections.map((s, i) => {
          const Icon = icons[i];
          return (
            <button
              aria-pressed={tab === i}
              key={s}
              className={tab === i ? "active" : ""}
              onClick={() => {
                T(i);
                ID(0);
              }}
            >
              <Icon size={15} />
              {s}
            </button>
          );
        })}
      </div>
      {tab === 0 ? (
        current ? (
          <Office
            key={current.id}
            o={current}
            update={update}
            orders={orders}
            kits={kits}
            items={items}
            back={() => ID(0)}
            dup={() => start(current)}
            saveKit={saveKit}
            saveItem={saveItem}
          />
        ) : (
          <Register orders={orders} open={ID} action={act} />
        )
      ) : tab === 4 ? (
        <Parameters params={settings} save={V} />
      ) : (
        <Library
          key={tab}
          tab={tab}
          kits={kits}
          items={items}
          orders={orders}
          rate={settings.rate}
          editKit={B}
          editItem={E}
          openOrder={(n) => {
            T(0);
            ID(n);
          }}
        />
      )}
      {mode === "create" && (
        <Modal
          title="Создать закупку"
          desc="Начните с пустой партии или повторите ассортимент предыдущей."
          close={() => F("")}
        >
          <Field label="Название партии">
            <input
              autoFocus
              value={name}
              placeholder="Например, электроника · январь"
              onChange={(e) => N(e.target.value)}
            />
          </Field>
          <Field label="Ассортимент">
            <select value={from} onChange={(e) => R(e.target.value)}>
              <option value="">Пустая партия</option>
              {orders.map((o) => (
                <option value={o.id} key={o.id}>
                  {orderNo(o.id)} · {o.name}
                </option>
              ))}
            </select>
          </Field>
          <SaveBar
            label="Создать закупку"
            close={() => F("")}
            save={create}
            disabled={!name.trim()}
          />
        </Modal>
      )}
      {target && mode === "rename" && (
        <TextForm
          title="Переименовать партию"
          initial={target.name}
          close={() => F("")}
          save={(s) => {
            update({ ...target, name: s });
            F("");
          }}
        />
      )}
      {target && mode === "delete" && (
        <Modal title="Удалить черновик?" desc={target.name} close={() => F("")}>
          <SaveBar
            close={() => F("")}
            label="Удалить"
            save={() => {
              O(orders.filter((o) => o.id !== target.id));
              F("");
            }}
          />
        </Modal>
      )}
      {(kit || mode === "kit") && (
        <KitEditor
          kit={kit}
          items={items}
          orders={orders}
          rate={settings.rate}
          save={saveKit}
          close={() => {
            B(null);
            F("");
          }}
          saveItem={saveItem}
        />
      )}
      {(item || mode === "item") && (
        <ItemEditor
          item={item}
          kits={kits}
          orders={orders}
          save={saveItem}
          close={() => {
            E(null);
            F("");
          }}
        />
      )}
    </div>
  );
}
