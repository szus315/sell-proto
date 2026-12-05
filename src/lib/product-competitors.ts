import type { Product } from "../../lib/products";
import type { ProductPeriod } from "../components/product-period";
import { DAY, type Grain } from "./product-dynamics";

export type Rival = { id: string; sku: string; name: string; img: string; color: string; own: boolean; rating: number | null; reviews: number | null; index: number };
export type RivalDay = { time: number; sales: number | null; price: number | null; stock: boolean | null };
export type RivalSummary = Rival & { sales: number | null; previous: number | null; change: number | null; price: number | null; previousPrice: number | null; stock: boolean | null; history: RivalDay[]; coverage: number };
export type RivalDataset = { rivals: RivalSummary[]; phrases: string[]; total: number | null; previousTotal: number | null; median: number | null; previousMedian: number | null; rank: number | null; previousRank: number | null };
export type RivalBucket = { start: number; end: number; time: number; days: number; median: number | null; total: number | null; values: Record<string, { sales: number | null; price: number | null; inStock: number; outStock: number; unknown: number }> };
const anchor = Date.UTC(2026, 11, 3);
const firstObservation = Date.UTC(2026, 8, 1);
const colors = ["#7e9fbd", "#9b8cb7", "#86a48d", "#bd9b73", "#b67e8a", "#799ea2", "#a5a16f", "#8e91b6", "#b08c72", "#8aa59f", "#ac8ead", "#8b9b75", "#b1a08a", "#8fa2b1", "#a58a8b", "#929c9c"];
const shops = ["РадиоМаркет", "ChipLab", "ТехноСклад", "Электроника PRO", "МикроМир", "Device Store", "РобоТех", "Плата Плюс", "ТехноДом", "Компонент", "Модуль", "МастерЧип", "Инженер", "ЭлектроЛаб", "Детали", "ТехноБаза"];
const mod = (value: number, base: number) => ((value % base) + base) % base;
export const median = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null).sort((a, b) => a - b);
  return known.length ? (known[Math.floor((known.length - 1) / 2)] + known[Math.floor(known.length / 2)]) / 2 : null;
};
const sum = (values: (number | null)[]) => values.length && values.every((v) => v !== null) ? values.reduce<number>((total, v) => total + v!, 0) : null;
const mean = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};
export const competitorChange = (current: number | null, previous: number | null) => current === null || previous === null || previous === 0 ? null : (current - previous) / previous * 100;
export const competitorNumber = (n: number | null, suffix = "", digits = 0) => n === null ? "—" : new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(n) + suffix;
export const changeLabel = (n: number | null) => n === null ? "—" : (n > 0 ? "+" : "") + competitorNumber(n, "%", 1);

function history(p: Product, rival: Rival, period: ProductPeriod): RivalDay[] {
  const rows: RivalDay[] = [];
  const base = (16 + p.id % 17) * (rival.own ? 1 : 1.65 - rival.index * 0.075);
  for (let time = Date.parse(period.start); time <= Date.parse(period.end); time += DAY) {
    const offset = Math.round((time - anchor) / DAY), cycle = mod(offset + rival.index * 3, 29);
    const covered = time >= firstObservation && time <= anchor && !(p.id === 1850 && rival.index % 5 === 0 && mod(offset, 13) === 0);
    const stock = !covered || mod(offset + rival.index, 37) === 0 ? null : cycle !== 7 && cycle !== 8;
    const price = !covered || mod(offset + rival.index, 23) === 0 ? null : Math.round((p.showcasePrice ?? p.sellerPrice ?? 700) * (rival.own ? 1 : 0.83 + rival.index * 0.021) * (cycle < 12 ? 1.03 : cycle < 23 ? 0.96 : 1));
    const sales = covered ? Math.max(0, Math.round(base * (1 + 0.13 * Math.sin(offset * 0.8 + rival.index)) * (1 + (offset / 120) * (rival.index % 2 ? -0.15 : 0.18)) * (stock === false ? 0.2 : 1))) : null;
    rows.push({ time, sales, price, stock });
  }
  return rows;
}
export function competitorData(p: Product, period: ProductPeriod): RivalDataset {
  const days = Math.round((Date.parse(period.end) - Date.parse(period.start)) / DAY) + 1;
  const previous = { start: new Date(Date.parse(period.start) - days * DAY).toISOString().slice(0, 10), end: new Date(Date.parse(period.start) - DAY).toISOString().slice(0, 10) };
  const items: Rival[] = [{ id: "own", sku: p.sku, name: p.name, img: p.img, color: "var(--copper)", own: true, rating: 4.8, reviews: 328, index: 0 }];
  // One explicit empty-monitoring fixture; all other products have 16 direct rivals.
  if (p.id !== 1863) shops.forEach((shop, i) => items.push({ id: `c${i + 1}`, sku: String(1928304100 + p.id * 17 + i * 819), name: `${p.name} · ${shop}`, img: p.img, color: colors[i], own: false, rating: i === 12 ? null : 4.3 + i % 7 / 10, reviews: i === 12 ? null : 56 + (16 - i) * 47, index: i + 1 }));
  const rivals = items.map((item) => {
    const current = history(p, item, period), prior = history(p, item, previous);
    const sales = sum(current.map((d) => d.sales)), before = sum(prior.map((d) => d.sales));
    const lastPrice = (rows: RivalDay[]) => [...rows].reverse().find((d) => d.price !== null)?.price ?? null;
    return { ...item, sales, previous: before, change: competitorChange(sales, before), price: lastPrice(current), previousPrice: lastPrice(prior), stock: current.at(-1)?.stock ?? null, history: current, coverage: current.filter((d) => d.sales !== null).length / current.length };
  });
  const total = sum(rivals.map((r) => r.sales)), previousTotal = sum(rivals.map((r) => r.previous));
  const rank = (key: "sales" | "previous") => rivals.length <= 1 || rivals.some((r) => r[key] === null) ? null : 1 + rivals.filter((r) => r[key]! > rivals[0][key]!).length;
  return { rivals, total, previousTotal, rank: rank("sales"), previousRank: rank("previous"), median: median(rivals.filter((r) => !r.own).map((r) => r.price)), previousMedian: median(rivals.filter((r) => !r.own).map((r) => r.previousPrice)), phrases: [p.name.split(",")[0], p.article.replaceAll("-", " "), `${p.name.split(" ")[0]} купить`] };
}
export function searchPosition(rival: Rival, phrase: number): number | null | "outside" {
  if ((rival.index + phrase) % 13 === 9) return null;
  if ((rival.index + phrase * 3) % 11 === 7) return "outside";
  return 3 + mod(rival.index * 17 + phrase * 23, 96);
}
export function competitorBuckets(rivals: RivalSummary[], grain: Grain): RivalBucket[] {
  const groups = new Map<number, number[]>();
  (rivals[0]?.history ?? []).forEach((day, i) => {
    const date = new Date(day.time);
    const key = grain === "day" ? day.time : grain === "month" ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1) : day.time - mod(date.getUTCDay() - 1, 7) * DAY;
    const indices = groups.get(key) ?? []; indices.push(i); groups.set(key, indices);
  });
  return [...groups.values()].map((indices) => {
    const start = rivals[0].history[indices[0]].time, end = rivals[0].history[indices.at(-1)!].time + DAY;
    const values = Object.fromEntries(rivals.map((rival) => {
      const rows = indices.map((i) => rival.history[i]);
      return [rival.id, { sales: sum(rows.map((d) => d.sales)), price: mean(rows.map((d) => d.price)), inStock: rows.filter((d) => d.stock === true).length, outStock: rows.filter((d) => d.stock === false).length, unknown: rows.filter((d) => d.stock === null).length }];
    }));
    return { start, end, time: (start + end) / 2, days: indices.length, values, total: sum(Object.values(values).map((v) => v.sales)), median: mean(indices.map((i) => median(rivals.filter((r) => !r.own).map((r) => r.history[i].price)))) };
  });
}
export const sortedRivals = (rivals: RivalSummary[]) => [...rivals].sort((a, b) => Number(b.own) - Number(a.own) || (b.sales ?? -Infinity) - (a.sales ?? -Infinity));
