"use client";
import { Fragment, useState } from "react";
import { Download, Plus, ExternalLink } from "lucide-react";
import {
  Order,
  Item,
  Kit,
  calc,
  kitCost,
  fmt,
  yuan,
  rub,
  indexItems,
  orderNo,
} from "@/lib/procurement";
import {
  Modal,
  SearchBox,
  Filter,
  Num,
  Grid,
  Identity,
  SaveBar,
} from "./proc-ui";
import { KitEditor } from "./proc-editors";
export function Picker({
  o,
  orders,
  items,
  kits,
  standalone,
  close,
  add,
  saveKit,
  saveItem,
}: {
  o: Order;
  orders: Order[];
  items: Item[];
  kits: Kit[];
  standalone: boolean;
  close: () => void;
  add: (s: Record<string, number>, items: boolean) => void;
  saveKit: (v: Kit) => void;
  saveItem: (v: Item) => void;
}) {
  const [physical, M] = useState(standalone),
    [sel, S] = useState<Record<string, number>>({}),
    [q, Q] = useState(""),
    [cat, C] = useState(""),
    [link, L] = useState(""),
    [recent, R] = useState(false),
    [create, N] = useState(false);
  const ids = indexItems(items),
    src = physical ? items : kits,
    previous = (v: Item | Kit) => {
      const prev = orders
        .filter((x) => x.id !== o.id)
        .find((x) =>
          physical
            ? calc(x).rows.some((r) => r.id === v.id)
            : x.lines.some((l) => l.kit.id === v.id),
        );
      return prev
        ? (physical
            ? calc(prev).rows.find((r) => r.id === v.id)?.buy
            : prev.lines.find((l) => l.kit.id === v.id)?.qty) || 0
        : 0;
    };
  function choose(id: string, n: number) {
    const next = { ...sel };
    if (n > 0) next[id] = n;
    else delete next[id];
    S(next);
  }
  return (
    <Modal
      wide
      title="Добавить в партию"
      desc="Выберите позиции и укажите плановое количество."
      close={close}
    >
      <div className="pc-subtabs">
        {["Комплекты", "Отдельные позиции"].map((s, i) => (
          <button
            key={s}
            className={+physical === i ? "active" : ""}
            onClick={() => {
              M(!!i);
              S({});
              C("");
              Q("");
              L("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="pc-actions">
        <SearchBox value={q} onChange={Q} />
        <Filter
          label="Категория"
          options={[...new Set(src.map((v) => v.cat))]}
          value={cat}
          change={C}
        />
        {!physical && (
          <Filter
            label="Привязка"
            options={["Связанные", "Без привязки"]}
            value={link}
            change={L}
          />
        )}
        <label className="pc-check">
          <input
            type="checkbox"
            checked={recent}
            onChange={(e) => R(e.target.checked)}
          />
          Ранее закупались
        </label>
      </div>
      <Grid
        heads={[
          "",
          "Позиция",
          "Категория",
          "Цена",
          "Ранее, шт.",
          "Добавить, шт.",
        ]}
      >
        {src
          .filter(
            (v) =>
              (v.name + v.sku).toLowerCase().includes(q.toLowerCase()) &&
              (!cat || v.cat === cat) &&
              (!link ||
                ("links" in v &&
                  !!v.links.length === (link === "Связанные"))) &&
              (!recent || previous(v) > 0),
          )
          .map((v) => (
            <tr key={v.id}>
              <td>
                <input
                  aria-label={"Выбрать " + v.name}
                  type="checkbox"
                  checked={!!sel[v.id]}
                  onChange={(e) => choose(v.id, e.target.checked ? 1 : 0)}
                />
              </td>
              <td>
                <Identity name={v.name} img={v.img} sub={v.sku} />
              </td>
              <td>{v.cat}</td>
              <td>
                {yuan("parts" in v ? kitCost(v, ids) : v.offers[v.def].price)}
              </td>
              <td>{fmt(previous(v))}</td>
              <td>
                <Num
                  label={"Добавить " + v.name}
                  value={sel[v.id] || 0}
                  step="1"
                  onChange={(n) => choose(v.id, n)}
                />
              </td>
            </tr>
          ))}
      </Grid>
      {!physical && (
        <button className="pc-btn" onClick={() => N(true)}>
          <Plus size={14} />
          Создать новый комплект
        </button>
      )}
      <SaveBar
        close={close}
        disabled={!Object.keys(sel).length}
        label={"Добавить · " + Object.keys(sel).length}
        save={() => add(sel, physical)}
      />
      {create && (
        <KitEditor
          kit={null}
          items={items}
          orders={orders}
          rate={o.params.rate}
          saveItem={saveItem}
          close={() => N(false)}
          save={(v) => {
            saveKit(v);
            N(false);
            choose(v.id, 1);
          }}
        />
      )}
    </Modal>
  );
}
export function safeUrl(s: string) {
  try {
    const u = new URL(s);
    return u.protocol === "https:" &&
      (u.hostname === "1688.com" || u.hostname.endsWith(".1688.com"))
      ? u.href
      : "";
  } catch {
    return "";
  }
}
export function AgentRequest({ o, close }: { o: Order; close: () => void }) {
  const [group, G] = useState(o.params.group),
    [photos, P] = useState(o.params.photos),
    [saved, S] = useState(false);
  const rows = calc(o).rows.filter((r) => r.buy > 0),
    groups = group
      ? [...new Set(rows.map((r) => r.offer.supplier))]
      : ["Все позиции"];
  const warnings = rows.filter(
    (r) =>
      !safeUrl(r.offer.url) ||
      !r.offer.variant ||
      !r.offer.zh ||
      !r.price ||
      !r.item.img,
  );
  function download() {
    const lines = groups.flatMap((s) =>
      rows
        .filter((r) => !group || r.offer.supplier === s)
        .map((r) => ({
          ...(photos
            ? {
                Фото: r.item.img.startsWith("/")
                  ? location.origin + r.item.img
                  : r.item.img,
              }
            : {}),
          Название: r.item.name,
          Поставщик: r.offer.supplier,
          "1688": safeUrl(r.offer.url),
          Вариант: r.offer.variant,
          "Китайское название": r.offer.zh,
          Количество: r.buy,
          Упаковок: r.packages,
          "Цена CNY": r.price,
          "Сумма CNY": Number(r.cost.toFixed(2)),
          Комментарий: [r.offer.note, o.comments[r.offer.supplier]]
            .filter(Boolean)
            .join("; "),
        })),
    );
    const blob = new Blob(
        [JSON.stringify({ Партия: orderNo(o.id), Позиции: lines }, null, 2)],
        { type: "application/json;charset=utf-8" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = orderNo(o.id) + "-заявка.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    S(true);
  }
  return (
    <Modal
      wide
      title="Заявка агенту"
      desc={orderNo(o.id) + " · " + o.name + " · Предпросмотр внешней заявки"}
      close={close}
    >
      <div className="pc-actions">
        <label className="pc-check">
          <input
            type="checkbox"
            checked={group}
            onChange={(e) => G(e.target.checked)}
          />
          По поставщикам
        </label>
        <label className="pc-check">
          <input
            type="checkbox"
            checked={photos}
            onChange={(e) => P(e.target.checked)}
          />
          Фотографии
        </label>
      </div>
      {warnings.length > 0 && (
        <p className="pc-note pc-warn">
          Проверьте ссылки, варианты, фото и цены:{" "}
          {warnings.map((r) => r.item.name).join(", ")}
        </p>
      )}
      <Grid
        heads={[
          "Позиция / ссылка",
          "Вариант",
          "Поставщик",
          "Количество",
          "Упаковки",
          "Цена",
          "Сумма",
          "Комментарий",
        ]}
      >
        {groups.map((s) => (
          <Fragment key={s}>
            {group && (
              <tr className="pc-group">
                <td colSpan={8}>{s}</td>
              </tr>
            )}
            {rows
              .filter((r) => !group || s === r.offer.supplier)
              .map((r) => (
                <tr key={r.id}>
                  <td>
                    {photos ? (
                      <Identity name={r.item.name} img={r.item.img} />
                    ) : (
                      r.item.name
                    )}
                    {safeUrl(r.offer.url) && (
                      <a
                        className="pc-link"
                        href={safeUrl(r.offer.url)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Открыть 1688 ↗
                      </a>
                    )}
                  </td>
                  <td>
                    {r.offer.variant}
                    <br />
                    {r.offer.zh}
                  </td>
                  <td>{r.offer.supplier}</td>
                  <td>{fmt(r.buy)}</td>
                  <td>{r.packages}</td>
                  <td>{yuan(r.price)}</td>
                  <td>{yuan(r.cost)}</td>
                  <td>
                    {[r.offer.note, o.comments[r.offer.supplier]]
                      .filter(Boolean)
                      .join("; ") || "—"}
                  </td>
                </tr>
              ))}
          </Fragment>
        ))}
      </Grid>
      <div className="pc-save">
        <span className="pc-caption" role="status">
          {saved ? "Файл заявки скачан" : "Тестовый формат: JSON"}
        </span>
        <button
          className="pc-primary"
          disabled={!rows.length}
          onClick={download}
        >
          <Download size={15} />
          Скачать заявку
        </button>
      </div>
    </Modal>
  );
}
