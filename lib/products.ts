export type Product = {
  id: number;
  name: string;
  sku: string;
  article: string;
  img: string;
  showcasePrice: number | null;
  sellerPrice: number | null;
  stock: number | null;
  outOfStockDays: number;
  archived: boolean;
  daily: number[];
  sales: number;
  previousSales: number;
  revenue: number;
  ads: number;
};

export type PriceMode = "showcase" | "seller";

export const PERIOD_DAYS = 28;
export const PERIOD_END = new Date(2026, 11, 3);
export const PERIOD_START = new Date(2026, 10, 6);
export const OOS_HIDE_AFTER = 5;
export const LOW_STOCK_DAYS = 14;
export const CRITICAL_STOCK_DAYS = 7;

type Seed = {
  name: string;
  article: string;
  img: number;
  ext?: "png";
  showcase: number | null;
  seller: number | null;
  stock: number | null;
  perDay: number;
  trend: number;
  previous: number;
  adsShare: number;
  oos?: number;
  archived?: boolean;
};

const seeds: Seed[] = [
  { name: "ESP32-S3 DevKitC N16R8", article: "ESP-S3-N16R8", img: 3, showcase: 1189, seller: 1290, stock: 412, perDay: 23, trend: 0.18, previous: 538, adsShare: 0.07 },
  { name: "ESP32-WROOM-32 DevKit V1, Type-C", article: "ESP-WR32-TC", img: 3, showcase: 549, seller: 590, stock: 96, perDay: 19, trend: -0.04, previous: 562, adsShare: 0.05 },
  { name: "ESP32-C3 SuperMini", article: "ESP-C3-MINI", img: 3, showcase: 389, seller: 420, stock: 1240, perDay: 31, trend: 0.32, previous: 641, adsShare: 0.09 },
  { name: "Дисплей TFT 2.8\" ST7789V, 240×320", article: "TFT-28-7789V", img: 1, showcase: 1049, seller: 1120, stock: 58, perDay: 9, trend: 0.06, previous: 241, adsShare: 0.06 },
  { name: "Дисплей TFT 2.0\" ST7789, 240×320", article: "TFT-20-7789", img: 1, showcase: 689, seller: 740, stock: 0, perDay: 7, trend: -0.1, previous: 214, adsShare: 0.04, oos: 2 },
  { name: "Дисплей TFT 1.54\" 240×240", article: "TFT-154-SPI", img: 1, showcase: null, seller: 590, stock: 214, perDay: 6, trend: -0.22, previous: 221, adsShare: 0.03 },
  { name: "Модуль CYD ESP32 2.8\" с тачскрином", article: "CYD-2432S028", img: 3, showcase: 2390, seller: 2590, stock: 37, perDay: 5.4, trend: 0.41, previous: 104, adsShare: 0.11 },
  { name: "ESP32-S3 3.5\" сенсорный дисплей", article: "ESP-S3-35CT", img: 3, showcase: 4290, seller: 4490, stock: 142, perDay: 2.3, trend: 0.12, previous: 58, adsShare: 0.12 },
  { name: "Сервопривод DS3225 25 кг, 270°", article: "SRV-DS3225-270", img: 2, showcase: 1790, seller: 1890, stock: 64, perDay: 6.1, trend: 0.08, previous: 158, adsShare: 0.08 },
  { name: "Сервопривод MG996R металлический", article: "SRV-MG996R", img: 2, showcase: 459, seller: 490, stock: 18, perDay: 4.6, trend: -0.06, previous: 137, adsShare: 0.05 },
  { name: "Сервопривод SG90 9 г, 5 шт", article: "SRV-SG90-5", img: 2, showcase: 799, seller: 850, stock: null, perDay: 8.2, trend: 0.03, previous: 223, adsShare: 0.04 },
  { name: "Arduino Uno R3 CH340, кабель USB", article: "ARD-UNO-CH340", img: 8, ext: "png", showcase: 829, seller: 890, stock: 286, perDay: 12.4, trend: 0.05, previous: 331, adsShare: 0.06 },
  { name: "Arduino Nano V3 Type-C, распаянная", article: "ARD-NANO-TC", img: 8, ext: "png", showcase: 469, seller: 490, stock: 0, perDay: 14.2, trend: 0.14, previous: 352, adsShare: 0.05, oos: 4 },
  { name: "Arduino Mega 2560 R3", article: "ARD-MEGA-2560", img: 8, ext: "png", showcase: 1690, seller: null, stock: 49, perDay: 1.9, trend: -0.12, previous: 61, adsShare: 0.02 },
  { name: "Arduino Pro Micro ATmega32U4", article: "ARD-PROMICRO", img: 8, ext: "png", showcase: 649, seller: 690, stock: 0, perDay: 3.2, trend: -0.3, previous: 118, adsShare: 0, oos: 11 },
  { name: "Подшипник 608ZZ, 10 шт", article: "BRG-608ZZ-10", img: 9, ext: "png", showcase: 329, seller: 350, stock: 1860, perDay: 26, trend: 0.02, previous: 714, adsShare: 0.03 },
  { name: "Подшипник 625ZZ, 10 шт", article: "BRG-625ZZ-10", img: 9, ext: "png", showcase: 289, seller: 310, stock: 128, perDay: 11.5, trend: 0.24, previous: 262, adsShare: 0.04 },
  { name: "Линейный подшипник LM8UU, 4 шт", article: "BRG-LM8UU-4", img: 9, ext: "png", showcase: null, seller: null, stock: 240, perDay: 4.1, trend: -0.08, previous: 126, adsShare: 0.02 },
  { name: "Подшипник 6001-2RS, 4 шт", article: "BRG-6001-4", img: 9, ext: "png", showcase: 259, seller: 290, stock: 0, perDay: 0.9, trend: -0.4, previous: 41, adsShare: 0, oos: 23 },
  { name: "Плата RP2040 с гребёнками и кабелем", article: "RP2040-STD", img: 0, showcase: 549, seller: 590, stock: 1520, perDay: 41, trend: 0.11, previous: 1034, adsShare: 0.07 },
  { name: "RP2040-Zero, распаянная", article: "RP2040-ZERO", img: 0, showcase: 489, seller: 520, stock: 22, perDay: 3.4, trend: 0.36, previous: 70, adsShare: 0.09 },
  { name: "OLED 0.96\" SSD1306 I2C", article: "OLED-096-I2C", img: 1, showcase: 249, seller: 270, stock: 340, perDay: 17.5, trend: -0.15, previous: 576, adsShare: 0.05 },
  { name: "Динамик 3 Вт 4 Ом, 2 шт", article: "SPK-3W4R-2", img: 4, showcase: 219, seller: 240, stock: 74, perDay: 2.2, trend: 0.01, previous: 61, adsShare: 0 },
  { name: "Набор проводов Dupont, 120 шт", article: "DUP-120-MIX", img: 6, showcase: 299, seller: 320, stock: 9, perDay: 15.1, trend: 0.09, previous: 389, adsShare: 0.03 },
  { name: "Сервопривод MG90S, 2 шт", article: "SRV-MG90S-2", img: 2, showcase: 549, seller: 590, stock: 0, perDay: 0, trend: 0, previous: 12, adsShare: 0, oos: 40, archived: true },
];

function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const products: Product[] = seeds.map((s, i) => {
  const next = random(i * 977 + 41),
    oos = s.stock === 0 ? s.oos || 0 : 0,
    daily = Array.from({ length: PERIOD_DAYS }, (_, d) => {
      if (d >= PERIOD_DAYS - oos) return 0;
      const drift = 1 + s.trend * (d / PERIOD_DAYS - 0.5),
        weekend = d % 7 === 5 || d % 7 === 6 ? 1.18 : 1;
      return Math.max(0, Math.round(s.perDay * drift * weekend * (0.72 + next() * 0.56)));
    }),
    sales = daily.reduce((a, b) => a + b, 0),
    unit = (s.seller ?? s.showcase ?? 0) * 0.94,
    revenue = Math.round(sales * unit);
  return {
    id: 1840 + i,
    name: s.name,
    sku: String(1428703190 + i * 7341),
    article: s.article,
    img: `/parts-${s.img}.${s.ext || "webp"}`,
    showcasePrice: s.showcase,
    sellerPrice: s.seller,
    stock: s.stock,
    outOfStockDays: oos,
    archived: !!s.archived,
    daily,
    sales,
    previousSales: s.previous,
    revenue,
    ads: Math.round(revenue * s.adsShare),
  };
});

export const growth = (p: Product) =>
  p.previousSales ? (p.sales - p.previousSales) / p.previousSales : null;

export const coverDays = (p: Product) => {
  if (p.stock === null) return null;
  if (p.stock === 0) return 0;
  const perDay = p.sales / PERIOD_DAYS;
  return perDay ? p.stock / perDay : Infinity;
};

export const priceOf = (p: Product, mode: PriceMode) =>
  mode === "showcase" ? p.showcasePrice : p.sellerPrice;

export const isLongOutOfStock = (p: Product) =>
  p.stock === 0 && p.outOfStockDays > OOS_HIDE_AFTER;

export const lowStock = (list: Product[]) =>
  list
    .filter((p) => {
      if (p.archived || p.stock === null) return false;
      if (p.stock === 0) return p.outOfStockDays <= OOS_HIDE_AFTER;
      return (coverDays(p) ?? Infinity) < LOW_STOCK_DAYS;
    })
    .sort((a, b) => {
      const ca = coverDays(a) ?? 0,
        cb = coverDays(b) ?? 0;
      if (ca === 0 && cb === 0) return b.sales - a.sales;
      return ca - cb;
    });

export const ozonUrl = (p: Product) =>
  `https://seller.ozon.ru/app/products?search=${p.sku}`;

const rub = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
export const money = (n: number) => rub.format(n) + " ₽";
export const count = (n: number) => rub.format(n);
export const percent = (n: number) =>
  (n > 0 ? "+" : n < 0 ? "−" : "") +
  new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(Math.abs(n * 100)) +
  "%";

const day = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" });
export const periodLabel = `${day.format(PERIOD_START)} — ${day.format(PERIOD_END)}`;
