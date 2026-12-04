"use client";
import { Fragment, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Plus,
  Pencil,
  Check,
  RefreshCw,
  Wallet,
  TrendingUp,
  Scale,
  Percent,
  Coins,
  Layers3,
  ListFilter,
  ExternalLink,
} from "lucide-react";
import {
  Order,
  Kit,
  Item,
  Adj,
  calc,
  copy,
  fmt,
  rub,
  yuan,
  date,
  statuses,
  markets,
  orderNo,
  indexItems,
  roles,
  allocations,
} from "@/lib/procurement";
import {
  Grid,
  Menu,
  Field,
  Num,
  Empty,
  Identity,
  SearchBox,
  TextForm,
  Modal,
  SaveBar,
  Badge,
  Sel,
} from "./proc-ui";
import { Parameters, KitEditor } from "./proc-library";
import { AgentRequest, Picker, safeUrl } from "./proc-request";
const views = [
  "Комплекты",
  "К выкупу",
  "Поставщики",
  "Экономика",
  "Расходы и доставка",
];
export function Office({
  o,
  orders,
  items,
  kits,
  update,
  back,
  dup,
  saveKit,
  saveItem,
}: {
  o: Order;
  orders: Order[];
  items: Item[];
  kits: Kit[];
  update: (o: Order) => void;
  back: () => void;
  dup: () => void;
  saveKit: (k: Kit) => void;
  saveItem: (i: Item) => void;
}) {
  const [v, V] = useState(0),
    [exp, X] = useState<string[]>([]),
    [q, Q] = useState(""),
    [mode, M] = useState(""),
    [ki, K] = useState(""),
    [group, G] = useState(false),
    [status, S] = useState(o.status);
  const c = calc(o),
    locked = o.status !== statuses[0],
    ids = indexItems(items),
    sup = [...new Set(c.rows.map((r) => r.offer.supplier))],
    selected = o.lines.find((l) => l.kit.id === ki),
    close = () => M("");
  function toggle(s: string) {
    X(exp.includes(s) ? exp.filter((k) => k !== s) : [...exp, s]);
  }
  function edit(p: Partial<Order>) {
    if (!locked) update({ ...o, ...p });
  }
  function adj(id: string, a: Adj) {
    edit({ adj: { ...o.adj, [id]: { ...o.adj[id], ...a } } });
  }
  function qty(id: string, n: number) {
    edit({
      lines: o.lines.map((l) => (l.kit.id === id ? { ...l, qty: n } : l)),
    });
  }
  function add(counts: Record<string, number>, physical: boolean) {
    const lines = copy(o.lines),
      extra = { ...o.extra },
      snap = { ...o.items };
    const currentIds = new Set(c.rows.map((r) => r.id));
    function snapshot(id: string) {
      if (!currentIds.has(id)) snap[id] = copy(ids[id]);
    }
    Object.entries(counts).forEach(([id, n]) => {
      if (physical) {
        snapshot(id);
        extra[id] = (extra[id] || 0) + n;
      } else {
        const found = lines.find((l) => l.kit.id === id);
        if (found) found.qty += n;
        else {
          const k = kits.find((k) => k.id === id)!;
          k.parts.forEach((p) => snapshot(p.id));
          lines.push({ kit: copy(k), qty: n });
        }
      }
    });
    edit({ items: snap, lines, extra });
    close();
  }
  function openKit(id: string, m: string) {
    K(id);
    M(m);
  }
  const stats = [
    ["Общий бюджет", rub(c.budget), Wallet],
    ["Поступления", rub(c.net), Coins],
    ["Ожидаемая прибыль", rub(c.profit), TrendingUp],
    ["ROI", fmt(c.roi, 1) + "%", Percent],
    ["Расчётный вес", fmt(c.weight, 2) + " кг", Scale],
  ] as const;
  const check = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  const price = (id: string) => {
    const r = c.rows.find((r) => r.id === id)!;
    return (
      <span className="pc-inline">
        <Num
          label={"Цена " + r.item.name}
          disabled={locked}
          value={r.price}
          onChange={(n) => adj(id, { price: n })}
        />
        {r.adj.price !== undefined && (
          <span className="pc-tag" title="Цена только для этой партии">
            Партия
          </span>
        )}
        {r.tiered && (
          <span
            className="pc-tag"
            title={`Оптовая цена вместо базовой ¥${r.offer.price}`}
          >
            Опт
          </span>
        )}
      </span>
    );
  };
  const heads = [
    "Позиция",
    "Вариант",
    "Поставщик",
    "Нужно",
    "Купить, шт.",
    "Шт./уп.",
    "Упаковок",
    "Цена, ¥",
    "Сумма",
    "",
  ];
  function purchaseRow(r: (typeof c.rows)[number]) {
    return (
      <Fragment key={r.id}>
        <tr>
          <td>
            <button className="pc-inline" onClick={() => toggle(r.id)}>
              {exp.includes(r.id) ? (
                <ChevronDown size={13} />
              ) : (
                <ChevronRight size={13} />
              )}
              <Identity img={r.item.img} name={r.item.name} sub={r.item.sku} />
            </button>
          </td>
          <td>{r.offer.variant}</td>
          <td>
            <select
              aria-label="Выбрать предложение"
              disabled={locked}
              value={r.adj.offer ?? r.item.def}
              onChange={(e) =>
                adj(r.id, { offer: +e.target.value, price: undefined })
              }
            >
              {r.item.offers.map((a, i) => (
                <option key={i} value={i}>
                  {a.supplier}
                </option>
              ))}
            </select>
          </td>
          <td>{fmt(r.need)}</td>
          <td>
            <Num
              label={"Купить " + r.item.name}
              disabled={locked}
              value={r.buy}
              step="1"
              onChange={(n) => adj(r.id, { buy: n })}
            />
            <small className="pc-caption">
              {" "}
              {r.adj.buy !== undefined ? "Вручную" : "Расчёт"}
            </small>
          </td>
          <td>{r.pack}</td>
          <td>{r.packages}</td>
          <td>{price(r.id)}</td>
          <td>{yuan(r.cost)}</td>
          <td>
            <Menu
              options={[
                ["Источники потребности", () => toggle(r.id)],
                ...(!locked
                  ? ([
                      [
                        "Сбросить количество",
                        () => adj(r.id, { buy: undefined }),
                      ],
                      ["Сбросить цену", () => adj(r.id, { price: undefined })],
                    ] as [string, () => void][])
                  : []),
                ...(safeUrl(r.offer.url)
                  ? ([
                      [
                        "Открыть 1688",
                        () =>
                          window.open(
                            safeUrl(r.offer.url),
                            "_blank",
                            "noopener,noreferrer",
                          ),
                      ],
                    ] as [string, () => void][])
                  : []),
              ]}
            />
          </td>
        </tr>
        {exp.includes(r.id) && (
          <tr className="pc-nested">
            <td colSpan={10}>
              <h3>Источники потребности · {r.item.name}</h3>
              {o.lines
                .filter((l) => l.kit.parts.some((p) => p.id === r.id))
                .map((l) => (
                  <p key={l.kit.id}>
                    {l.kit.name} —{" "}
                    {fmt(
                      l.qty *
                        l.kit.parts
                          .filter((p) => p.id === r.id)
                          .reduce((s, p) => s + p.n, 0),
                    )}{" "}
                    шт.
                  </p>
                ))}
              <div className="pc-actions">
                <Field label="На складе, шт.">
                  <Num
                    value={r.stock}
                    label="На складе"
                    step="1"
                    disabled={locked}
                    onChange={(n) => adj(r.id, { stock: n })}
                  />
                </Field>
                <Field label="Резерв, %">
                  <Num
                    value={
                      r.adj.reserve ??
                      (r.item.cat === "Упаковка" ? o.params.reserve : 0)
                    }
                    label="Резерв"
                    disabled={locked}
                    onChange={(n) => adj(r.id, { reserve: n })}
                  />
                </Field>
                <Field label="Дополнительно, шт.">
                  <Num
                    label="Дополнительно"
                    value={r.extra}
                    step="1"
                    disabled={locked}
                    onChange={(n) => edit({ extra: { ...o.extra, [r.id]: n } })}
                  />
                </Field>
                <b>
                  Расход: {fmt(r.used)} · Остаток: {fmt(r.remain)} шт.
                </b>
                {r.remain < 0 && (
                  <span className="pc-warn">Недостаточно для сборки</span>
                )}
              </div>
            </td>
          </tr>
        )}
      </Fragment>
    );
  }
  const roleCost = roles.map((role) =>
    o.lines.reduce(
      (s, l) =>
        s +
        l.kit.parts
          .filter((p) => p.role === role)
          .reduce(
            (u, p) =>
              u +
              p.n *
                l.qty *
                (c.rows.find((r) => r.id === p.id)?.price || 0) *
                o.params.rate,
            0,
          ),
      0,
    ),
  );
  return (
    <div className="pc-office pc-stack">
      <div className="pc-actions">
        <button className="pc-link pc-inline" onClick={back}>
          <ArrowLeft size={14} />
          Все партии
        </button>
        <ChevronRight size={12} />
        <code>{orderNo(o.id)}</code>
      </div>
      <div className="pc-order-head">
        <div>
          <div className="pc-title-row">
            <h1>{o.name}</h1>
            {!locked && (
              <button
                className="pc-icon"
                aria-label="Переименовать"
                onClick={() => M("rename")}
              >
                <Pencil size={14} />
              </button>
            )}
            <Badge s={o.status} />
          </div>
          <small>
            {locked ? "Исторический снимок" : "Сохранено в сессии"} ·{" "}
            {date(o.date)}
          </small>
        </div>
        <div className="pc-actions">
          <button className="pc-btn" onClick={() => M("export")}>
            <Download size={15} />
            Экспорт заявки
          </button>
          <Menu
            options={[
              ["Дублировать партию", dup],
              ...(statuses.indexOf(o.status) < 6
                ? ([
                    [
                      "Сменить статус",
                      () => {
                        S(o.status);
                        M("status");
                      },
                    ],
                  ] as [string, () => void][])
                : []),
              ...(!locked
                ? ([["Обновить из каталога", () => M("refresh")]] as [
                    string,
                    () => void,
                  ][])
                : []),
            ]}
          />
        </div>
      </div>
      <div className="pc-metrics">
        {stats.map(([s, value, I], i) => (
          <button
            key={s}
            className={"pc-stat metric-" + i}
            onClick={() => M("metrics")}
          >
            <span className="pc-stat-label">
              <I size={14} />
              {s}
            </span>
            <strong>{value}</strong>
          </button>
        ))}
      </div>
      <div className="pc-subtabs">
        {views.map((s, i) => (
          <button
            key={s}
            className={v === i ? "active" : ""}
            onClick={() => {
              V(i);
              Q("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {v < 3 ? (
        <section className="pc-register">
          <div className="pc-section-title">
            <div className="pc-title-row">
              <h2>
                {
                  [
                    "Плановые комплекты",
                    "Позиции к выкупу",
                    "Заказы поставщикам",
                  ][v]
                }
              </h2>
              <span className="pc-count">
                {[o.lines.length, c.rows.length, sup.length][v]}
              </span>
            </div>
            {!locked && v < 2 && (
              <button
                className="pc-primary"
                onClick={() => M(v === 0 ? "pick" : "extra")}
              >
                <Plus size={14} />
                {v === 0 ? "Добавить комплекты" : "Добавить позицию"}
              </button>
            )}
          </div>
          <div className="pc-tools">
            <SearchBox value={q} onChange={Q} placeholder="Найти в партии…" />
            {v === 1 && (
              <label className="pc-check">
                <input
                  type="checkbox"
                  checked={group}
                  onChange={(e) => G(e.target.checked)}
                />
                По поставщикам
              </label>
            )}
          </div>
          {v === 0 ? (
            <Grid
              heads={[
                "Название комплекта",
                "Товар магазина",
                "План, шт.",
                "Себест. / шт.",
                "Стоимость",
                "Прибыль",
                "ROI",
                "",
              ]}
            >
              {c.lines
                .filter((l) => check(l.kit.name + l.kit.sku))
                .map((l) => (
                  <Fragment key={l.kit.id}>
                    <tr>
                      <td>
                        <button
                          className="pc-inline"
                          onClick={() => toggle(l.kit.id)}
                        >
                          {exp.includes(l.kit.id) ? (
                            <ChevronDown size={13} />
                          ) : (
                            <ChevronRight size={13} />
                          )}
                          <Identity
                            name={l.kit.name}
                            img={l.kit.img}
                            sub={l.kit.sku}
                          />
                        </button>
                      </td>
                      <td>
                        {l.kit.links.length ? (
                          <button
                            className="pc-link"
                            onClick={() => openKit(l.kit.id, "market")}
                          >
                            {l.kit.links[0]}
                          </button>
                        ) : (
                          "Без привязки"
                        )}
                      </td>
                      <td>
                        <Num
                          label={"План " + l.kit.name}
                          value={l.qty}
                          step="1"
                          disabled={locked}
                          onChange={(n) => qty(l.kit.id, n)}
                        />
                      </td>
                      <td>{rub(l.cost)}</td>
                      <td>{rub(l.cost * l.qty)}</td>
                      <td className="pc-positive">{rub(l.profit * l.qty)}</td>
                      <td>{fmt(l.roi, 1)}%</td>
                      <td>
                        <Menu
                          options={[
                            ["Спецификация", () => openKit(l.kit.id, "spec")],
                            ...(!locked
                              ? ([
                                  [
                                    "Изменить состав партии",
                                    () => openKit(l.kit.id, "edit"),
                                  ],
                                  [
                                    "Удалить из партии",
                                    () =>
                                      edit({
                                        lines: o.lines.filter(
                                          (x) => x.kit.id !== l.kit.id,
                                        ),
                                      }),
                                  ],
                                ] as [string, () => void][])
                              : []),
                          ]}
                        />
                      </td>
                    </tr>
                    {exp.includes(l.kit.id) && (
                      <tr className="pc-nested">
                        <td colSpan={8}>
                          <h3>Состав · {l.kit.name}</h3>
                          <Grid
                            heads={[
                              "Компонент",
                              "Роль",
                              "На комплект",
                              "Всего, шт.",
                              "Цена, ¥",
                              "Поставщик",
                              "Сумма",
                            ]}
                          >
                            {l.kit.parts.map((p, i) => {
                              const r = c.rows.find((r) => r.id === p.id)!;
                              return (
                                <tr key={i}>
                                  <td>{r.item.name}</td>
                                  <td>{p.role}</td>
                                  <td>{p.n}</td>
                                  <td>{fmt(p.n * l.qty)}</td>
                                  <td>{price(p.id)}</td>
                                  <td>{r.offer.supplier}</td>
                                  <td>{yuan(r.price * p.n * l.qty)}</td>
                                </tr>
                              );
                            })}
                          </Grid>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
            </Grid>
          ) : v === 1 ? (
            <Grid heads={heads}>
              {(group ? sup : [""]).map((s) => (
                <Fragment key={s}>
                  {group && (
                    <tr className="pc-group">
                      <td colSpan={10}>{s}</td>
                    </tr>
                  )}
                  {c.rows
                    .filter(
                      (r) =>
                        (!group || r.offer.supplier === s) &&
                        check(r.item.name + r.item.sku),
                    )
                    .map(purchaseRow)}
                </Fragment>
              ))}
            </Grid>
          ) : (
            <Grid
              heads={[
                "Поставщик",
                "Позиций",
                "Количество",
                "Закупка, ¥",
                "Закупка, ₽",
                "Доставка КНР, ¥",
                "Комментарий",
              ]}
            >
              {sup.filter(check).map((s) => {
                const rs = c.rows.filter((r) => r.offer.supplier === s),
                  total = rs.reduce((n, r) => n + r.cost, 0);
                return (
                  <Fragment key={s}>
                    <tr>
                      <td>
                        <button className="pc-inline" onClick={() => toggle(s)}>
                          <ChevronRight size={13} />
                          {s}
                        </button>
                      </td>
                      <td>{rs.length}</td>
                      <td>{fmt(rs.reduce((n, r) => n + r.buy, 0))}</td>
                      <td>{yuan(total)}</td>
                      <td>{rub(total * o.params.rate)}</td>
                      <td>
                        <Num
                          label="Доставка поставщика"
                          disabled={locked}
                          value={o.domestic[s] || 0}
                          onChange={(n) =>
                            edit({ domestic: { ...o.domestic, [s]: n } })
                          }
                        />
                      </td>
                      <td>
                        <input
                          disabled={locked}
                          aria-label="Комментарий поставщику"
                          value={o.comments[s] || ""}
                          onChange={(e) =>
                            edit({
                              comments: { ...o.comments, [s]: e.target.value },
                            })
                          }
                        />
                      </td>
                    </tr>
                    {exp.includes(s) && (
                      <tr className="pc-nested">
                        <td colSpan={7}>
                          {rs.map((r) => (
                            <p key={r.id}>
                              {r.item.name} · {fmt(r.buy)} шт. · {yuan(r.cost)}
                            </p>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </Grid>
          )}
          {!o.lines.length && !c.rows.length && <Empty />}
        </section>
      ) : v === 3 ? (
        <>
          <section className="pc-panel pc-padded pc-stack">
            <h2>Структура себестоимости</h2>
            <div className="pc-form">
              {[
                ...roles,
                "Доставка по Китаю",
                "Международная доставка",
                "Комиссия агента",
                "Доп. расходы",
              ].map((s, i) => (
                <div key={s}>
                  <small className="pc-caption">{s}</small>
                  <div>
                    {rub(
                      [
                        ...roleCost,
                        c.domestic,
                        c.ship,
                        c.fee,
                        o.params.other + o.params.transport,
                      ][i],
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="pc-note">
              Денежный отток: {rub(c.budget)} · Себестоимость готовых
              комплектов: {rub(c.consumed)}. Неиспользованные материалы остаются
              на складе.
            </div>
          </section>
          <div className="pc-panel">
            <Grid
              heads={[
                "Комплект",
                "Количество",
                "Себестоимость / шт.",
                "Поступления / шт.",
                "Прибыль партии",
                "ROI",
              ]}
            >
              {c.lines.map((l) => (
                <tr key={l.kit.id}>
                  <td>{l.kit.name}</td>
                  <td>{l.qty}</td>
                  <td>{rub(l.cost)}</td>
                  <td>
                    {!l.kit.links.length && !locked ? (
                      <Num
                        label="Поступления"
                        value={l.kit.proceeds}
                        onChange={(n) =>
                          edit({
                            lines: o.lines.map((x) =>
                              x.kit.id === l.kit.id
                                ? { ...x, kit: { ...x.kit, proceeds: n } }
                                : x,
                            ),
                          })
                        }
                      />
                    ) : (
                      rub(l.kit.proceeds)
                    )}
                  </td>
                  <td className="pc-positive">{rub(l.profit * l.qty)}</td>
                  <td>{fmt(l.roi, 1)}%</td>
                </tr>
              ))}
            </Grid>
          </div>
        </>
      ) : (
        <>
          <Parameters
            order
            locked={locked}
            params={o.params}
            save={(p) => edit({ params: p })}
          />
          <div className="pc-inline-stats">
            {[
              ["Вес", fmt(c.weight, 2) + " кг"],
              ["Объём", fmt(c.volume, 3) + " м³"],
              ["Логистика", rub(c.domestic + c.ship)],
              [
                "Доп. расходы",
                rub(o.params.other + o.params.transport + c.fee),
              ],
            ].map(([s, n]) => (
              <div key={s}>
                <small>{s}</small>
                <b>{n}</b>
              </div>
            ))}
          </div>
          {c.rows.some(
            (r) => !r.item.weight || r.item.dims.some((n) => !n),
          ) && (
            <p className="pc-note pc-warn">
              Не указан вес или габариты:{" "}
              {c.rows
                .filter((r) => !r.item.weight || r.item.dims.some((n) => !n))
                .map((r) => r.item.name)
                .join(", ")}
            </p>
          )}
          {o.params.allocation === allocations[4] && (
            <Grid heads={["Позиция", "Вес распределения (доли)"]}>
              {c.rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.item.name}</td>
                  <td>
                    <Num
                      label="Доля расходов"
                      disabled={locked}
                      value={r.adj.manual ?? 1}
                      onChange={(n) => adj(r.id, { manual: n })}
                    />
                  </td>
                </tr>
              ))}
            </Grid>
          )}
        </>
      )}
      {mode === "metrics" && (
        <Modal title="Расчёт показателей" close={close}>
          <Grid heads={["Показатель", "Значение"]}>
            {[
              ["Выкуп × курс", rub(c.cny * o.params.rate)],
              ["Логистика, комиссия и расходы", rub(c.fees)],
              ["Общий бюджет", rub(c.budget)],
              ["Поступления после расходов площадки", rub(c.net)],
              [
                "Себестоимость использованных компонентов с расходами",
                rub(c.consumed),
              ],
              ["Прибыль = поступления − себестоимость", rub(c.profit)],
              ["ROI = прибыль / себестоимость", fmt(c.roi, 1) + "%"],
              ["Вес закупаемых единиц", fmt(c.weight, 2) + " кг"],
            ].map(([s, n]) => (
              <tr key={s}>
                <td className="pc-break">{s}</td>
                <td>{n}</td>
              </tr>
            ))}
          </Grid>
        </Modal>
      )}
      {mode === "rename" && (
        <TextForm
          title="Название партии"
          initial={o.name}
          close={close}
          save={(s) => {
            edit({ name: s });
            close();
          }}
        />
      )}
      {mode === "status" && (
        <Modal
          title="Изменить статус"
          desc="После подтверждения спецификация и цены фиксируются."
          close={close}
        >
          <Sel
            options={statuses.slice(statuses.indexOf(o.status))}
            label="Статус"
            value={status}
            onChange={S}
          />
          <SaveBar
            close={close}
            save={() => {
              update({ ...o, status });
              close();
            }}
          />
        </Modal>
      )}
      {mode === "refresh" && (
        <Modal
          title="Обновить из каталога?"
          desc="Составы и предложения будут заменены текущими. Ручные цены и выбор поставщиков будут сброшены. Количества и остатки сохранятся."
          close={close}
        >
          <SaveBar
            label="Обновить"
            close={close}
            save={() => {
              edit({
                items: { ...o.items, ...ids },
                lines: o.lines.map((l) => ({
                  ...l,
                  kit: copy(kits.find((k) => k.id === l.kit.id) || l.kit),
                })),
                adj: Object.fromEntries(
                  Object.entries(o.adj).map(([id, a]) => [
                    id,
                    { ...a, price: undefined, offer: undefined },
                  ]),
                ),
              });
              close();
            }}
          />
        </Modal>
      )}
      {mode === "export" && <AgentRequest o={o} close={close} />}
      {(mode === "pick" || mode === "extra") && (
        <Picker
          o={o}
          orders={orders}
          items={items}
          kits={kits}
          standalone={mode === "extra"}
          add={add}
          close={close}
          saveKit={saveKit}
          saveItem={saveItem}
        />
      )}
      {selected && (mode === "spec" || mode === "edit") && (
        <KitEditor
          kit={selected.kit}
          local
          readonly={mode === "spec" || locked}
          items={Object.values({ ...ids, ...o.items }).map((i) => {
            const r = c.rows.find((r) => r.id === i.id);
            return r
              ? {
                  ...i,
                  def: r.adj.offer ?? i.def,
                  offers: i.offers.map((a) =>
                    a === r.offer ? { ...a, price: r.price } : a,
                  ),
                }
              : i;
          })}
          orders={orders}
          rate={o.params.rate}
          close={close}
          saveItem={saveItem}
          save={(k) => {
            edit({
              lines: o.lines.map((l) =>
                l.kit.id === ki ? { ...l, kit: k } : l,
              ),
              items: { ...ids, ...o.items },
            });
            close();
          }}
        />
      )}
      {selected && mode === "market" && (
        <Modal title="Товар магазина" close={close}>
          {markets
            .filter((m) => selected.kit.links.includes(m.id))
            .map((m) => (
              <div className="pc-stack" key={m.id}>
                <Identity img={selected.kit.img} name={m.name} sub={m.id} />
                <p>
                  Поступления после расходов маркетплейса: {rub(m.net)} / шт.
                </p>
              </div>
            ))}
        </Modal>
      )}
    </div>
  );
}
