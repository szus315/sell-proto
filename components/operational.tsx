"use client";
import { useState, useEffect, useRef } from "react";
import {
  Button,
  Modal,
  Menu,
  Status,
  Title,
  Tabs,
  Period,
  Metrics,
  Table,
  fmt,
  ResourceIdentity,
} from "./primitives";
import { Plus, Play, PlugZap, RotateCw, AlertCircle } from "lucide-react";
let saved = {
  url: "https://windmill.example.test",
  workspace: "sellcenter",
  timeout: "30",
  suffix: "7f2a",
};
export function Settings() {
  const [form, set] = useState(saved),
    [token, setToken] = useState(""),
    [msg, note] = useState("Соединение установлено");
  return (
    <>
      <Title
        name="Настройки Windmill"
        desc="Параметры подключения к рабочему пространству Windmill."
      />
      <form
        className="form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          saved = { ...form, suffix: token.slice(-4) || form.suffix };
          set(saved);
          setToken("");
          note("Изменения сохранены");
        }}
      >
        <h2>Подключение</h2>
        <label>
          Базовый URL API
          <input
            type="url"
            required
            value={form.url}
            onChange={(e) => set({ ...form, url: e.target.value })}
          />
        </label>
        <label>
          Рабочее пространство
          <input
            required
            value={form.workspace}
            onChange={(e) => set({ ...form, workspace: e.target.value })}
          />
        </label>
        <h2>Доступ и параметры</h2>
        <label>
          API-токен
          <input
            type="password"
            autoComplete="off"
            value={token}
            placeholder={"•••• •••• •••• " + form.suffix}
            onChange={(e) => setToken(e.target.value)}
          />
          <small>
            Токен сохранён. Оставьте поле пустым, чтобы не менять его.
          </small>
        </label>
        <label>
          Тайм-аут, сек
          <input
            type="number"
            min="1"
            max="300"
            required
            value={form.timeout}
            onChange={(e) => set({ ...form, timeout: e.target.value })}
          />
        </label>
        <label>
          URL интерфейса
          <input
            readOnly
            value={`${form.url.replace(/\/$/, "")}/workspace/${form.workspace}`}
          />
        </label>
        <div className="row wrap">
          <Button type="submit">Сохранить изменения</Button>
          <Button
            type="button"
            variant="outline"
            onClick={(e) => {
              if (e.currentTarget.form?.reportValidity())
                note("Проверка завершена · демо-соединение доступно");
            }}
          >
            <PlugZap />
            Проверить связь
          </Button>
        </div>
        <div role="status">
          <Status>{msg}</Status>
        </div>
      </form>
    </>
  );
}
type Plugin = {
  name: string;
  cap: string;
  key: string;
  path: string;
  on: boolean;
};
let plugins: Plugin[] = [
  ["Каталог Ozon", "Импорт товаров", "ozon.catalog", "/ozon/catalog"],
  ["Заказы FBO", "Загрузка заказов", "ozon.fbo", "/ozon/fbo"],
  ["Финансы Ozon", "Учёт начислений", "ozon.finance", "/ozon/finance"],
  ["Остатки WB", "Складской учёт", "wb.stock", "/wb/stock"],
].map(([name, cap, key, path], i) => ({ name, cap, key, path, on: i !== 3 }));
const empty = { name: "", cap: "", key: "", path: "", on: true };
export function Resources() {
  const [rows, setRows] = useState(plugins),
    [id, edit] = useState<number | null>(null),
    [draft, setDraft] = useState(empty),
    [err, error] = useState("");
  function open(i: number) {
    setDraft(i < 0 ? empty : rows[i]);
    edit(i);
    error("");
  }
  function store(x: Plugin[]) {
    plugins = x;
    setRows(x);
  }
  return (
    <>
      <Title
        name="Реестр плагинов"
        desc="Источники данных и возможности подключённых плагинов."
        action={
          <Button onClick={() => open(-1)}>
            <Plus />
            Зарегистрировать плагин
          </Button>
        }
      />
      <div className="section-title">
        <h2>
          Плагины <span className="count">{rows.length}</span>
        </h2>
      </div>
      <div className="panel">
        <Table
          heads={[
            "Ресурс",
            "Возможность",
            "Ключ источника",
            "Путь интеграции",
            "Статус",
            "",
          ]}
        >
          {rows.map((r, i) => (
            <tr key={r.key}>
              <td>
                <ResourceIdentity name={r.name} />
              </td>
              <td>{r.cap}</td>
              <td>
                <code>{r.key}</code>
              </td>
              <td>
                <code>{r.path}</code>
              </td>
              <td>
                <Status tone={r.on ? "good" : "neutral"}>
                  {r.on ? "Включён" : "Отключён"}
                </Status>
              </td>
              <td>
                <Menu
                  options={[
                    ["Настроить", () => open(i)],
                    [
                      r.on ? "Отключить" : "Включить",
                      () =>
                        store(
                          rows.map((p, j) =>
                            i === j ? { ...p, on: !p.on } : p,
                          ),
                        ),
                    ],
                  ]}
                />
              </td>
            </tr>
          ))}
        </Table>
      </div>
      {id !== null && (
        <Modal
          title={id < 0 ? "Регистрация плагина" : "Конфигурация плагина"}
          sheet={id >= 0}
          close={() => edit(null)}
        >
          <form
            className="form-fields"
            onSubmit={(e) => {
              e.preventDefault();
              if (rows.some((r, i) => i !== id && r.key === draft.key)) {
                error("Ключ источника уже используется");
                return;
              }
              store(
                id < 0
                  ? [...rows, draft]
                  : rows.map((p, i) => (i === id ? draft : p)),
              );
              edit(null);
            }}
          >
            {(
              [
                ["name", "Название"],
                ["cap", "Возможность"],
                ["key", "Ключ источника"],
                ["path", "Путь интеграции"],
              ] as const
            ).map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  required
                  value={draft[k]}
                  onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={draft.on}
                onChange={(e) => setDraft({ ...draft, on: e.target.checked })}
              />
              Плагин включён
            </label>
            {err && <p role="alert">{err}</p>}
            <div className="row">
              <Button type="submit">
                {id < 0 ? "Зарегистрировать" : "Сохранить"}
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => edit(null)}
              >
                Отмена
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
const sources = ["Каталог", "FBO", "Финансы", "Возвраты", "Остатки", "Реклама"],
  areas = [
    "Карточки товаров",
    "Отправления со склада",
    "Начисления и комиссии",
    "Заявки на возврат",
    "Доступные остатки",
    "Расходы кампаний",
  ],
  states = ["Успешно", "Выполняется", "Ошибка", "Не запускался"],
  tones = ["good", "warn", "bad", "neutral"];
export function Operations() {
  const [tab, T] = useState("Обзор"),
    [per, P] = useState(1),
    [st, S] = useState([0, 1, 0, 2, 0, 3]),
    [times, time] = useState([
      "10:42",
      "10:44",
      "10:40",
      "09:15",
      "10:38",
      "—",
    ]),
    [log, L] = useState([
      "10:44 · FBO · Выполняется",
      "10:42 · Каталог · Успешно",
      "09:15 · Возвраты · Ошибка",
    ]),
    [err, E] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function launch(i: number) {
    const t = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
    S((v) => v.map((s, j) => (j === i ? 1 : s)));
    time((v) => v.map((s, j) => (j === i ? t : s)));
    L((v) => [`${t} · ${sources[i]} · Выполняется`, ...v]);
    timers.current.push(
      setTimeout(() => {
        S((v) => v.map((s, j) => (j === i ? 0 : s)));
        L((v) => [`${t} · ${sources[i]} · Успешно`, ...v]);
      }, 1300),
    );
  }
  useEffect(() => {
    const t = setTimeout(() => {
      S((v) => v.map((s, j) => (j === 1 ? 0 : s)));
      L((v) => ["10:45 · FBO · Успешно", ...v]);
    }, 30000);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <Title
        name="Синхронизация данных"
        desc="Загрузка данных маркетплейсов и состояние источников."
      />
      <Tabs items={["Обзор", "Журнал запусков"]} value={tab} onChange={T} />
      {tab === "Обзор" ? (
        <div className="flow">
          <Period value={per} change={P} />
          <Metrics
            items={["Начисления", "Товары", "Возвраты", "Заказы"].map(
              (k, i) => [
                k,
                fmt(Math.round([1781, 61, 390, 654][i] * [0.16, 1, 4][per])),
              ],
            )}
          />
          <h2>Источники данных</h2>
          <div className="panel">
            <Table
              heads={[
                "Источник",
                "Область загрузки",
                "Статус",
                "Последний запуск",
                "Действия",
              ]}
            >
              {sources.map((n, i) => (
                <tr key={n}>
                  <td>{n}</td>
                  <td>{areas[i]}</td>
                  <td>
                    <Status tone={tones[st[i]]}>{states[st[i]]}</Status>
                  </td>
                  <td className="mono">{times[i]}</td>
                  <td>
                    <div className="row">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={st[i] === 1}
                        onClick={() => launch(i)}
                      >
                        <Play />
                        Запуск
                      </Button>
                      {st[i] === 2 && (
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Подробности ошибки"
                          onClick={() => E(true)}
                        >
                          <AlertCircle />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </div>
      ) : (
        <div className="panel flow">
          {log.map((x, i) => (
            <p key={i} className="log-line">
              {x}
            </p>
          ))}
        </div>
      )}
      {err && (
        <Modal sheet title="Ошибка загрузки" close={() => E(false)}>
          <Status tone="bad">Ошибка</Status>
          <h3>Возвраты</h3>
          <p>
            Источник не ответил за 30 секунд. Повторите запуск для загрузки
            данных.
          </p>
          <code>TIMEOUT · 504</code>
          <div>
            <Button
              onClick={() => {
                E(false);
                launch(3);
              }}
            >
              <RotateCw />
              Повторить запуск
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
