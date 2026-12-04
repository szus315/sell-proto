export const statuses = [
  "Черновик",
  "Запланирована",
  "На выкупе",
  "Выкуплена",
  "В пути",
  "Получена",
  "Завершена",
  "Отменена",
];
export const cats = ["Товар", "Аксессуар", "Упаковка", "Расходный материал"];
export const roles = [
  "Основной товар",
  "Аксессуар",
  "Упаковка",
  "Расходный материал",
];
export const suppliers = [
  "Shenzhen Yida Electronics",
  "Shenzhen LCD Store",
  "Dongguan Servo Tech",
  "Yiwu Pack Supply",
  "Shenzhen Wirelink",
];
export const allocations = [
  "По весу",
  "По объёму",
  "По стоимости",
  "По количеству",
  "Вручную",
];
export type Offer = {
  supplier: string;
  url: string;
  variant: string;
  zh: string;
  price: number;
  pack: number;
  min: number;
  note: string;
  date: string;
  tiers?: { from: number; price: number }[];
};
export function tierPrice(offer: Offer, qty: number) {
  const tier = (offer.tiers || [])
    .filter((t) => t.from > 0 && t.price > 0 && qty >= t.from)
    .sort((a, b) => b.from - a.from)[0];
  return tier ? tier.price : offer.price;
}
export type Item = {
  id: string;
  name: string;
  sku: string;
  cat: string;
  type: string;
  img: string;
  photos: string[];
  note: string;
  weight: number;
  dims: number[];
  offers: Offer[];
  def: number;
  history: { date: string; price: number }[];
};
export type Part = { id: string; n: number; role: string };
export type Kit = {
  id: string;
  name: string;
  sku: string;
  cat: string;
  img: string;
  note: string;
  links: string[];
  proceeds: number;
  parts: Part[];
};
export type Params = {
  rate: number;
  shipping: number;
  currency: string;
  agent: number;
  domestic: number;
  transport: number;
  other: number;
  reserve: number;
  allocation: string;
  group: boolean;
  photos: boolean;
};
export type Adj = {
  stock?: number;
  reserve?: number;
  buy?: number;
  price?: number;
  offer?: number;
  manual?: number;
};
export type Order = {
  id: number;
  name: string;
  status: string;
  date: string;
  lines: { kit: Kit; qty: number }[];
  items: Record<string, Item>;
  extra: Record<string, number>;
  adj: Record<string, Adj>;
  params: Params;
  comments: Record<string, string>;
  domestic: Record<string, number>;
};
export const defaults: Params = {
  rate: 12.4,
  shipping: 480,
  currency: "RUB",
  agent: 3,
  domestic: 0,
  transport: 450,
  other: 0,
  reserve: 0,
  allocation: allocations[0],
  group: true,
  photos: true,
};
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
export const fmt = (n: number, d = 0) =>
  Number(n || 0).toLocaleString("ru-RU", { maximumFractionDigits: d });
export const rub = (n: number) => fmt(n) + " ₽",
  yuan = (n: number) => "¥ " + fmt(n, 2),
  today = () => new Date().toISOString().slice(0, 10),
  date = (s: string) =>
    new Date(s + "T12:00:00")
      .toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(" г.", "");
export const img = (n: number) => `/parts-${n}.webp`;
const names = [
  "Плата RP2040",
  "Сервопривод DS3225",
  "Дисплей TFT 2.8 ST7789V",
  "Дисплей TFT 2.0 ST7789",
  "Дисплей TFT 1.54",
  "Модуль CYD ST7789",
  "ESP32-S3 2.8 CT",
  "ESP32-S3 3.5 CT",
  "Гребёнка 20P",
  "Гребёнка 3P",
  "Кабель USB-C",
  "Провода Dupont",
  "Динамик 8 Ом",
  "Картонный вкладыш",
  "Пакет 11×13+4",
  "Коробка 12×8×4",
];
const prices = [
  8.3, 35.84, 22.98, 15.98, 10.38, 49, 74, 90, 0.18, 0.08, 1.6, 0.65, 1.1, 0.15,
  0.09, 0.7,
];
export const initialItems: Item[] = names.map((name, i) => ({
  id: "i" + i,
  name,
  sku: `CN-${1040 + i}`,
  cat: cats[i < 8 ? 0 : i < 13 ? 1 : i === 13 ? 3 : 2],
  type: i < 8 ? "Электроника" : "Комплектующие",
  img: img([0, 2, 1, 1, 1, 3, 3, 6, 6, 6, 4, 7, 6, 5, 5, 5][i]),
  photos: [],
  note: "",
  weight: [10, 100, 60, 25, 20, 80, 90, 110, 1, 0.3, 12, 5, 7, 2, 1.5, 30][i],
  dims: [i === 14 ? 110 : 55, 25, 8],
  def: 0,
  offers: [0, 1].map((v) => ({
    supplier:
      suppliers[
        (i === 1 ? 2 : i >= 13 ? 3 : i >= 8 ? 4 : i >= 2 && i <= 4 ? 1 : 0) +
          v ===
        5
          ? 0
          : (i === 1
              ? 2
              : i >= 13
                ? 3
                : i >= 8
                  ? 4
                  : i >= 2 && i <= 4
                    ? 1
                    : 0) + v
      ],
    price: +(prices[i] * (1 + 0.06 * v)).toFixed(2),
    pack: i === 14 ? 950 : i === 13 ? 100 : i === 8 ? 20 : 1,
    min: 1,
    url: `https://detail.1688.com/offer/${689032711400 + i}.html`,
    variant: i === 14 ? "Прозрачный, 11×13+4 см" : name + " · стандарт",
    zh: i >= 13 ? "标准包装" : "标准型号",
    note: "",
    date: "2026-11-28",
    tiers:
      v === 0 && i === 0
        ? [
            { from: 1000, price: 7.9 },
            { from: 2000, price: 7.5 },
          ]
        : v === 0 && i === 14
          ? [{ from: 2850, price: 0.08 }]
          : undefined,
  })),
  history: [
    { date: "2026-10-15", price: +(prices[i] * 1.03).toFixed(2) },
    { date: "2026-11-28", price: prices[i] },
  ],
}));
export const markets = names
  .slice(0, 8)
  .map((n, i) => ({
    id: "OZ-" + (8972401 + i),
    name: n + " с аксессуарами",
    net: Math.round(prices[i] * 22 + 160),
  }));
export const initialKits: Kit[] = Array.from({ length: 18 }, (_, i) => {
  const j = i % 8;
  return {
    id: "k" + i,
    sku: "KIT-" + (2001 + i),
    name:
      [
        "RP2040",
        "DS3225",
        "TFT 2.8 ST7789V",
        "TFT 2.0 ST7789",
        "TFT 1.54",
        "CYD ST7789",
        "ESP32-S3 2.8 CT",
        "ESP32-S3 3.5 CT",
      ][j] + [" Standard", " Plus", " Pro"][Math.floor(i / 8)],
    cat: j === 1 ? "Приводы" : j >= 2 && j < 5 ? "Дисплеи" : "Микроконтроллеры",
    img: initialItems[j].img,
    note: "",
    links: i < 8 ? [markets[j].id] : [],
    proceeds: markets[j].net + (i >= 8 ? 80 : 0),
    parts: [
      { id: "i" + j, n: 1, role: roles[0] },
      { id: "i" + (j === 0 ? 8 : 10), n: j === 0 ? 2 : 1, role: roles[1] },
      { id: "i14", n: 1, role: roles[2] },
      ...(j === 0
        ? [
            { id: "i9", n: 1, role: roles[1] },
            { id: "i10", n: 1, role: roles[1] },
          ]
        : []),
    ],
  };
});
export const indexItems = (items: Item[]) =>
  Object.fromEntries(items.map((i) => [i.id, copy(i)]));
export function empty(
  id: number,
  name: string,
  p: Params,
  items: Item[],
): Order {
  return {
    id,
    name,
    status: statuses[0],
    date: today(),
    lines: [],
    items: indexItems(items),
    extra: {},
    adj: {},
    params: copy(p),
    comments: {},
    domestic: {},
  };
}
const titles = [
  "Электроника · декабрь",
  "Дисплеи и модули TFT",
  "Платы ESP32 и RP2040",
  "Сервоприводы DS3225",
  "Аксессуары и упаковка",
  "Модули для разработки",
  "Дисплеи ST7789",
  "Электроника · ноябрь",
  "Кабели и разъёмы",
  "Платы расширения",
  "Упаковка и расходники",
  "Электроника · октябрь",
];
export const initialOrders: Order[] = titles.map((s, i) => {
  const o = empty(128 - i, s, defaults, initialItems);
  o.date = new Date(Date.UTC(2026, 11, 3 - i * 3)).toISOString().slice(0, 10);
  o.status = statuses[[0, 2, 4, 1, 0, 5, 6, 6, 4, 3, 7, 6][i]];
  o.lines = Array.from({ length: i === 0 ? 18 : 3 + (i % 5) }, (_, n) => ({
    kit: copy(initialKits[(n + [0, 2, 6, 1, 0, 5, 3, 0, 6, 0, 1, 0][i]) % 18]),
    qty:
      i === 0 && n === 0
        ? 2000
        : i === 0 && n === 2
          ? 600
          : 20 + ((i + n * 3) % 9) * 10,
  }));
  if (i === 4 || i === 8 || i === 10) o.extra["i15"] = 500;
  Object.values(o.items).forEach((t) =>
    t.offers.forEach(
      (a) => (a.price = +(a.price * (1 - i * 0.006)).toFixed(2)),
    ),
  );
  return o;
});
export function calc(o: Order) {
  const demand: Record<string, number> = {};
  o.lines.forEach((l) =>
    l.kit.parts.forEach(
      (p) => (demand[p.id] = (demand[p.id] || 0) + p.n * l.qty),
    ),
  );
  const rows = [...new Set([...Object.keys(demand), ...Object.keys(o.extra)])]
    .filter((id) => o.items[id])
    .map((id) => {
      const item = o.items[id],
        adj = o.adj[id] || {},
        offer = item.offers[adj.offer ?? item.def],
        used = demand[id] || 0,
        extra = o.extra[id] || 0,
        need = used + extra,
        stock = adj.stock || 0,
        reserve = adj.reserve ?? (item.cat === cats[2] ? o.params.reserve : 0),
        net = Math.max(0, need * (1 + reserve / 100) - stock),
        pack = Math.max(1, offer.pack),
        buy =
          adj.buy ??
          Math.ceil((net ? Math.max(offer.min, net) : 0) / pack) * pack,
        listPrice = tierPrice(offer, buy),
        price = adj.price ?? listPrice;
      return {
        tiered: adj.price === undefined && listPrice !== offer.price,
        id,
        item,
        offer,
        adj,
        used,
        extra,
        need,
        stock,
        buy,
        pack,
        packages: Math.ceil(buy / pack),
        remain: stock + buy - used,
        price,
        cost: buy * price,
        weight: (buy * item.weight) / 1000,
        volume: (buy * item.dims.reduce((a, b) => a * b, 1)) / 1e9,
      };
    });
  const sum = (f: (r: (typeof rows)[number]) => number) =>
      rows.reduce((s, r) => s + f(r), 0),
    cny = sum((r) => r.cost),
    weight = sum((r) => r.weight),
    volume = sum((r) => r.volume),
    p = o.params,
    domestic =
      (p.domestic + Object.values(o.domestic).reduce((a, b) => a + b, 0)) *
      p.rate,
    ship = weight * p.shipping * (p.currency === "CNY" ? p.rate : 1),
    fee = (cny * p.rate * p.agent) / 100,
    fees = domestic + ship + fee + p.transport + p.other,
    budget = cny * p.rate + fees;
  const basis = (r: (typeof rows)[number]) =>
      p.allocation === allocations[0]
        ? r.weight
        : p.allocation === allocations[1]
          ? r.volume
          : p.allocation === allocations[2]
            ? r.cost
            : p.allocation === allocations[3]
              ? r.buy
              : (r.adj.manual ?? 1),
    totalBasis = sum(basis);
  const unit = (id: string) => {
    const r = rows.find((r) => r.id === id);
    return r
      ? r.price * p.rate +
          (totalBasis && r.buy && r.used
            ? (((fees * basis(r)) / totalBasis / r.buy) *
                Math.min(r.buy, Math.max(0, r.used - r.stock))) /
              r.used
            : 0)
      : 0;
  };
  const lines = o.lines.map((l) => {
    const cost = l.kit.parts.reduce((s, c) => s + unit(c.id) * c.n, 0),
      profit = l.kit.proceeds - cost;
    return { ...l, cost, profit, roi: cost ? (profit / cost) * 100 : 0 };
  });
  const consumed = lines.reduce((s, l) => s + l.cost * l.qty, 0),
    net = lines.reduce((s, l) => s + l.qty * l.kit.proceeds, 0),
    profit = net - consumed;
  return {
    rows,
    lines,
    cny,
    weight,
    volume,
    fees,
    budget,
    consumed,
    net,
    profit,
    roi: consumed ? (profit / consumed) * 100 : 0,
    qty: lines.reduce((s, l) => s + l.qty, 0),
    domestic,
    ship,
    fee,
  };
}
export function kitCost(k: Kit, items: Record<string, Item>) {
  return k.parts.reduce(
    (s, p) => s + p.n * (items[p.id]?.offers[items[p.id].def].price || 0),
    0,
  );
}
export const orderNo = (id: number) => "ЗК-" + String(id).padStart(4, "0");
