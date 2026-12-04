import type { Product } from "../../lib/products";
import type { ProductPeriod } from "../components/product-period";

export const DAY = 86400000;
export const STOCK_COVERAGE = 0.9;
const anchor = Date.UTC(2026, 11, 3);
export type Grain = "day" | "week" | "month";
export type DemandDay = {
  time: number; orders: number; showcase: number | null; seller: number | null;
  competitor: number | null; stock: number | null; ads: number | null; advertising: boolean | null;
};
export type DemandBucket = DemandDay & {
  start: number; end: number; days: number; inStock: number; outStock: number;
  unknownStock: number; adDays: number; unknownAds: number;
};
const mod = (n: number, d: number) => ((n % d) + d) % d;

// Orders are an independent order-date ledger, not confirmed sales. Every date
// is deterministic so overlapping periods, KPI and chart share the same history.
export function demandHistory(p: Product, period: ProductPeriod): DemandDay[] {
  const result: DemandDay[] = [];
  const base = Math.max(1, p.sales / 28 * 1.12);
  for (let time = Date.parse(period.start); time <= Date.parse(period.end); time += DAY) {
    const offset = Math.round((time - anchor) / DAY);
    const phase = mod(offset + 27, 28);
    const advertising = mod(offset + p.id, 23) === 0 ? null : phase >= 2 && phase <= 6 || phase >= 13 && phase <= 18 || phase >= 24;
    const missingStock = p.stock === null ? mod(offset, 3) !== 0 : mod(offset + p.id, 41) === 0;
    const out = p.stock === 0 && offset > -p.outOfStockDays || phase === 7 || phase === 8 || phase === 19;
    const stock = offset === 0 ? p.stock : missingStock ? null : out ? 0 :
      Math.round((p.stock && p.stock > 0 ? p.stock : base * 12) + (27 - phase) * base * 0.8);
    const priceFactor = phase < 10 ? 1.04 : phase < 21 ? 0.94 : 1;
    const seller = p.sellerPrice === null || mod(offset + p.id, 37) === 0 ? null : Math.round(p.sellerPrice * priceFactor);
    const showcase = p.showcasePrice === null || mod(offset + p.id, 31) === 0 ? null : Math.round(p.showcasePrice * priceFactor);
    const competitor = mod(offset + p.id, 17) < 2 ? null :
      Math.round((p.showcasePrice ?? p.sellerPrice ?? 600) * (1.025 + 0.025 * Math.sin(offset / 5 + p.id)));
    const weekend = [0, 6].includes(new Date(time).getUTCDay()) ? 1.18 : 1;
    const orders = Math.max(0, Math.round(base * weekend * (advertising ? 1.22 : 0.94) / priceFactor *
      (0.9 + 0.15 * Math.sin(offset * 1.7 + p.id)) * (stock === 0 ? 0.24 : 1)));
    const ads = advertising === null ? null : advertising ? Math.round((p.ads / 18 + base * 6) * (0.85 + 0.2 * Math.cos(offset))) : 0;
    result.push({ time, orders, stock, showcase, seller, competitor, ads, advertising });
  }
  return result;
}

export function demandKpis(data: DemandDay[]) {
  const days = data.length;
  const known = data.filter((d) => d.stock !== null);
  const available = known.filter((d) => d.stock! > 0);
  const out = known.filter((d) => d.stock === 0).length;
  const orders = data.reduce((sum, d) => sum + d.orders, 0);
  const prices = data.filter((d) => d.showcase !== null);
  const coverage = days ? known.length / days : 0;
  return {
    orders,
    pace: days ? orders / days : null,
    availablePace: coverage >= STOCK_COVERAGE && available.length ? available.reduce((sum, d) => sum + d.orders, 0) / available.length : null,
    availability: coverage >= STOCK_COVERAGE && known.length ? available.length / known.length * 100 : null,
    price: prices.length ? prices.reduce((sum, d) => sum + d.showcase!, 0) / prices.length : null,
    out: known.length ? out : null,
    coverage, unknownDays: days - known.length,
  };
}

function intervalStart(time: number, grain: Grain) {
  const date = new Date(time);
  if (grain === "month") return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  if (grain === "week") return time - mod(date.getUTCDay() - 1, 7) * DAY;
  return time;
}
export function aggregateDemand(data: DemandDay[], grain: Grain): DemandBucket[] {
  const groups = new Map<number, DemandDay[]>();
  for (const day of data) {
    const key = intervalStart(day.time, grain);
    const group = groups.get(key) ?? [];
    group.push(day);
    groups.set(key, group);
  }
  return [...groups.values()].map((days) => {
    const mean = (key: "showcase" | "seller" | "competitor") => {
      const known = days.filter((d) => d[key] !== null);
      return known.length ? known.reduce((sum, d) => sum + d[key]!, 0) / known.length : null;
    };
    const stocks = days.filter((d) => d.stock !== null);
    const start = days[0].time, end = days[days.length - 1].time + DAY;
    return {
      start, end, time: (start + end) / 2, days: days.length,
      orders: days.reduce((sum, d) => sum + d.orders, 0),
      ads: days.some((d) => d.ads === null) ? null : days.reduce((sum, d) => sum + d.ads!, 0),
      showcase: mean("showcase"), seller: mean("seller"), competitor: mean("competitor"),
      stock: stocks.length ? stocks[stocks.length - 1].stock : null,
      advertising: null,
      inStock: days.filter((d) => d.stock !== null && d.stock > 0).length,
      outStock: days.filter((d) => d.stock === 0).length,
      unknownStock: days.filter((d) => d.stock === null).length,
      adDays: days.filter((d) => d.advertising === true).length,
      unknownAds: days.filter((d) => d.advertising === null).length,
    };
  });
}
export function demandIntervals(data: DemandDay[], key: "stock" | "advertising") {
  const intervals: { start: number; end: number; state: "on" | "off" | "unknown" }[] = [];
  for (const day of data) {
    const value = day[key];
    const state = value === null ? "unknown" : key === "stock" ? value === 0 ? "on" : "off" : value ? "on" : "off";
    const last = intervals[intervals.length - 1];
    if (last && last.state === state && last.end === day.time) last.end += DAY;
    else intervals.push({ start: day.time, end: day.time + DAY, state });
  }
  return intervals;
}
export const demandNumber = (n: number | null, digits = 1) => n === null ? "—" : new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(n);
const dateFormatter = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
export const demandDate = (time: number) => dateFormatter.format(time);
export const bucketLabel = (bucket: DemandBucket) => bucket.days === 1 ? demandDate(bucket.start) : `${demandDate(bucket.start)} — ${demandDate(bucket.end - DAY)}`;
