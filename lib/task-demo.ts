export const cats = [
  "Синхронизация",
  "Наблюдение",
  "Аналитика",
  "Обслуживание",
];
export const states = [
  "В очереди",
  "Выполняется",
  "Успешно",
  "Частично выполнено",
  "Ошибка",
  "Отменено",
  "Пропущено",
];
export const reasons = [
  "По расписанию",
  "Вручную",
  "Первичная загрузка",
  "Повтор",
];
export const services = ["Ozon API", "Windmill", "Plugins", "Workers"];
export const periods: Record<number, string> = {
  15: "Каждые 15 минут",
  30: "Каждые 30 минут",
  60: "Каждый час",
  360: "Каждые 6 часов",
  1440: "Раз в сутки",
};
export const zones = [
  "Europe/Moscow",
  "Asia/Yekaterinburg",
  "Asia/Novosibirsk",
  "UTC",
];
export const base = Date.UTC(2026, 10, 29, 9, 45),
  day = 86400000;
export const date = (t: number, z = "Europe/Moscow") =>
  new Intl.DateTimeFormat("ru-RU", {
    timeZone: z,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(t);
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export type Kind = {
  id: string;
  name: string;
  cat: number;
  builtin: boolean;
  desc: string;
  unit: string;
  fields: string[];
  deps: string[];
};
const kind = (
  id: string,
  name: string,
  cat: number,
  desc: string,
  unit: string,
  fields: string[],
  deps: string[],
  builtin = false,
): Kind => ({ id, name, cat, builtin, desc, unit, fields, deps });
const api = ["Ozon API", "Windmill", "Workers"],
  watch = ["Plugins", "Workers"],
  worker = ["Windmill", "Workers"];
const sync = (id: string, name: string, unit: string) =>
  kind(
    "sync." + id,
    name,
    0,
    "Загружает изменения из Ozon за выбранный период.",
    unit,
    ["Период загрузки, дней"],
    api,
    true,
  );
const snap = (id: string, name: string, fields: string[]) =>
  kind(
    "snapshot." + id,
    name,
    1,
    "Фиксирует состояние на момент запуска для сравнения в динамике.",
    "Наблюдений",
    fields,
    api,
  );
const monitor = (id: string, name: string, fields: string[]) =>
  kind(
    "monitor." + id,
    name,
    1,
    "Собирает наблюдения по заданной выборке товаров на площадке.",
    "Проверено товаров",
    fields,
    watch,
  );
export const catalog = [
  sync("fbo", "Заказы FBO", "Загружено заказов"),
  sync("fbs", "Заказы FBS", "Загружено заказов"),
  sync("finance", "Финансовые операции", "Начислений"),
  sync("ads", "Рекламные кампании", "Кампаний"),
  sync("returns", "Возвраты", "Возвратов"),
  sync("catalog", "Каталог товаров", "Карточек"),
  sync("stock", "Остатки на складах", "Позиций"),
  kind(
    "analytics.economy",
    "Пересчёт экономики",
    2,
    "Рассчитывает экономику выбранных товаров.",
    "Проверено товаров",
    ["Товары", "Период загрузки, дней"],
    worker,
    true,
  ),
  kind(
    "analytics.reconcile",
    "Сверка финансов",
    2,
    "Сопоставляет операции и начисления.",
    "Найдено расхождений",
    ["Период загрузки, дней"],
    api,
    true,
  ),
  snap("stock", "Снимок остатков", ["Товары", "Склады"]),
  snap("prices", "Снимок цен", ["Товары"]),
  snap("ads", "Снимок участия в рекламе", ["Товары", "Кампании"]),
  snap("rates", "Снимок тарифов", ["Склады"]),
  monitor("prices", "Цены конкурентов", ["Конкуренты", "Товары"]),
  monitor("stocks", "Остатки конкурентов", ["Конкуренты", "Склады"]),
  monitor("rank", "Позиции в выдаче", ["Запросы", "Глубина поиска", "Товары"]),
  monitor("cards", "Мониторинг карточек", ["Товары"]),
  monitor("sales", "Мониторинг продаж", ["Товары", "Период загрузки, дней"]),
  monitor("reviews", "Мониторинг отзывов", ["Товары", "Период загрузки, дней"]),
  kind(
    "analysis.oos",
    "OOS-анализ",
    2,
    "Находит недоступные для заказа товары.",
    "Найдено OOS",
    ["Товары", "Склады"],
    api,
  ),
  kind(
    "analysis.rivals",
    "Анализ конкурентов",
    2,
    "Сравнивает ассортимент и цены конкурентов.",
    "Сравнений",
    ["Конкуренты", "Товары"],
    watch,
  ),
  kind(
    "report.digest",
    "Дайджест",
    2,
    "Готовит сводку показателей за период.",
    "Разделов отчёта",
    ["Период загрузки, дней"],
    worker,
  ),
  kind(
    "system.backup",
    "Резервное копирование",
    3,
    "Создаёт копию данных с ограниченным сроком хранения.",
    "Скопировано наборов",
    ["Срок хранения, дней"],
    worker,
  ),
];
export const typeOf = (id: string) => catalog.find((x) => x.id === id)!;
const defaults: Record<string, string> = {
  Товары: "Все товары",
  Склады: "Все склады",
  Конкуренты: "Магазин Север",
  Запросы: "хранение для дома",
  Кампании: "Все кампании",
  "Глубина поиска": "50",
  "Период загрузки, дней": "7",
  "Срок хранения, дней": "30",
};
export type Task = {
  id: string;
  type: string;
  name: string;
  auto: boolean;
  minutes: number;
  zone: string;
  next: number;
  params: Record<string, string>;
};
export type Run = {
  id: string;
  task: string;
  name: string;
  type: string;
  time: number;
  end: number | null;
  status: number;
  reason: number;
  range: string;
  params: Record<string, string>;
  executor: string;
  count: number;
  error: string;
  warning: string;
};
export type Store = {
  id: string;
  name: string;
  plugins: boolean;
  jobs: Task[];
  runs: Run[];
  now: number;
};
export const newTask = (k: Kind, id: string, now: number): Task => ({
  id,
  type: k.id,
  name: k.name,
  auto: true,
  minutes: 60,
  zone: zones[0],
  next: now + 3600000,
  params: Object.fromEntries(k.fields.map((f) => [f, defaults[f]])),
});
export const range = (t: number, n: number) =>
  `${iso(t - (n - 1) * day)} — ${iso(t)}`;
export function record(
  j: Task,
  time: number,
  status: number,
  reason: number,
  period: string,
  i: number,
): Run {
  return {
    id: j.id + "-" + time,
    task: j.id,
    name: j.name,
    type: j.type,
    time,
    end: status < 2 ? null : time + (status === 6 ? 0 : 8 + (i % 43)) * 1000,
    status,
    reason,
    range: period,
    params: { ...j.params, "Часовой пояс": j.zone },
    executor: j.type.startsWith("monitor")
      ? "Plugins / worker-02"
      : "Windmill / worker-01",
    count: [2, 3].includes(status)
      ? j.type === "analytics.reconcile"
        ? 3
        : 12 + (i % 280)
      : 0,
    error: status === 4 ? "Ozon API: превышено время ожидания ответа." : "",
    warning:
      status === 3
        ? "Часть записей не прошла проверку."
        : status === 6
          ? "Пропущен пересекающийся запуск."
          : "",
  };
}
export function makeStore(id: string, name: string, fresh: boolean): Store {
  const jobs = catalog
    .filter(
      (k) =>
        k.builtin ||
        (!fresh &&
          ["snapshot.prices", "system.backup", "analysis.oos"].includes(k.id)),
    )
    .map((k, i) => {
      const j = newTask(k, id + "/" + k.id, base);
      j.minutes = [15, 30, 60, 360, 1440][i % 5];
      j.next = base + j.minutes * 60000;
      j.auto = k.id !== "system.backup";
      return j;
    });
  const runs = jobs.flatMap((j, i) => {
    if (fresh)
      return typeOf(j.type).cat === 0
        ? [record(j, base + i, 0, 2, range(base, 365), i)]
        : [];
    return Array.from({ length: 20 }, (_, n) => {
      const t =
        base -
        (i + 1) * 60000 -
        n * j.minutes * 60000 -
        (i === 2 ? day * 2 : 0);
      const status =
        i === 2 && n === 0
          ? 4
          : n === 0 && i === 9
            ? 3
            : n === 5 && i % 3 === 0
              ? 4
              : n === 11
                ? 5
                : n === 13
                  ? 6
                  : 2;
      return record(
        j,
        t,
        status,
        n === 19 && i < 7 ? 2 : n % 7 === 3 || !j.auto ? 1 : 0,
        n === 19 && i < 7 ? fullRange(j, t) : range(t, Number(j.params['Период загрузки, дней'] || 1)),
        i * 21 + n,
      );
    });
  });
  return { id, name, jobs, runs, now: base, plugins: false };
}
export const available = (k: Kind, s: Store) =>
  !k.deps.includes("Plugins") || s.plugins;
export const sorted = (rs: Run[]) => [...rs].sort((a, b) => b.time - a.time);
export const duration = (r: Run) =>
  r.end === null
    ? r.status === 0
      ? "Не начат"
      : "В процессе"
    : `${Math.round((r.end - r.time) / 1000)} с`;
export const fullRange = (j: Task, t: number) =>
  range(t, j.type === "sync.ads" ? 90 : 365);
