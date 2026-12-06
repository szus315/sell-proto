import type { Product } from "../../lib/products";
import type { ProductPeriod } from "../components/product-period";
import { DAY, demandHistory, type Grain } from "./product-dynamics";

export type PromotionValues = { spend: number | null; adOrders: number | null; adRevenue: number | null; totalOrders: number | null; totalRevenue: number | null; comparable: boolean };
export type PromotionDay = PromotionValues & { time: number; participation: boolean | null };
export type PromotionCampaign = { id: string; name: string; status: string; days: PromotionDay[] };
export type PromotionData = { days: PromotionDay[]; campaigns: PromotionCampaign[] };
export type PromotionBucket = PromotionValues & { start: number; end: number; time: number; days: number; on: number; off: number; unknown: number; others: number | null; drr: number | null; totalDrr: number | null };
const anchor = Date.UTC(2026, 11, 3), first = Date.UTC(2026, 8, 1);
const mod = (n: number, d: number) => ((n % d) + d) % d;
const sum = (values: (number | null)[]) => values.length && values.every(v => v !== null) ? values.reduce<number>((a, b) => a + b!, 0) : null;
export const promotionRatio = (a: number | null, b: number | null) => a === null || b === null || b <= 0 ? null : a / b * 100;
export function promotionTotals(rows: PromotionValues[]) {
  const spend = sum(rows.map(r => r.spend)), adOrders = sum(rows.map(r => r.adOrders));
  const adRevenue = sum(rows.map(r => r.adRevenue)), totalRevenue = sum(rows.map(r => r.totalRevenue));
  const totalOrders = sum(rows.map(r => r.totalOrders)), comparable = rows.every(r => r.comparable);
  return { spend, adOrders, adRevenue, totalRevenue, totalOrders, comparable,
    drr: promotionRatio(spend, adRevenue), totalDrr: promotionRatio(spend, totalRevenue),
    share: comparable ? promotionRatio(adOrders, totalOrders) : null };
}

// Attribution is a deduplicated order-date ledger in units, with the same
// revenue basis as total orders. Never subtract incompatible attribution.
export function promotionData(p: Product, period: ProductPeriod): PromotionData {
  const demand = demandHistory(p, period);
  const count = p.id === 1863 ? 0 : p.id % 2 === 0 ? 2 : 1;
  const campaigns: PromotionCampaign[] = Array.from({ length: count }, (_, i) => ({
    id: `${p.id}-${i + 1}`, name: i === 0 ? "Продвижение в поиске" : "Трафареты · тест размещений",
    status: i === 0 ? "Активна" : p.id % 4 === 0 ? "Завершена" : "Остановлена", days: [],
  }));
  const days: PromotionDay[] = demand.map(d => {
    const offset = Math.round((d.time - anchor) / DAY);
    const covered = d.time >= first && d.time <= anchor;
    const missing = !covered || p.id === 1850 && mod(offset, 13) === 0;
    const totalOrders = covered ? d.orders : null;
    const totalRevenue = covered && p.sellerPrice !== null ? d.orders * p.sellerPrice : null;
    const comparable = covered && !(p.id === 1850 && mod(offset, 9) === 0);
    const participation = count === 0 ? covered ? false : null : covered ? d.advertising : null;
    const secondOn = count === 2 && offset >= -48 && offset <= -8;
    const phase = mod(offset + 27, 28);
    const scheduled = phase >= 2 && phase <= 6 || phase >= 13 && phase <= 18 || phase >= 24;
    // Participation history and the attribution ledger have independent coverage.
    const spend = count === 0 && covered ? 0 : missing ? null : scheduled ? Math.round((p.ads / 18 + Math.max(1, p.sales / 28 * 1.12) * 6) * (0.85 + 0.2 * Math.cos(offset))) : 0;
    // Some participating days have spend but no attributed orders; some have no spend.
    const paid = spend === null ? null : mod(offset, 19) === 0 ? 0 : spend;
    const adOrders = count === 0 && covered ? 0 : missing ? null : !scheduled || mod(offset, 11) === 0 ? 0 : Math.floor(d.orders * (0.25 + 0.3 * (1 + Math.sin(offset / 8)) / 2));
    const adRevenue = adOrders === 0 ? 0 : adOrders !== null && p.sellerPrice !== null ? adOrders * p.sellerPrice : null;
    campaigns.forEach((campaign, i) => {
      const weight = secondOn ? i === 0 ? 0.65 : 0.35 : i === 0 ? 1 : 0;
      const split = (value: number | null, share = weight) => share === 0 && covered ? 0 : value === null ? null : i === 0 ? Math.round(value * share) : value - Math.round(value * (1 - share));
      const orders = split(adOrders, secondOn ? i === 0 ? 0.75 : 0.25 : weight);
      campaign.days.push({ time: d.time, spend: split(paid), adOrders: orders,
        adRevenue: orders === 0 ? 0 : orders !== null && p.sellerPrice !== null ? orders * p.sellerPrice : null,
        totalOrders, totalRevenue, comparable,
        participation: !covered ? null : i === 1 && !secondOn ? false : participation });
    });
    return { time: d.time, spend: paid, adOrders, adRevenue, totalOrders, totalRevenue, comparable, participation };
  });
  return { days, campaigns: campaigns.filter(c => c.days.some(d => d.participation !== false)) };
}

export function promotionBuckets(rows: PromotionDay[], grain: Grain): PromotionBucket[] {
  const groups = new Map<number, PromotionDay[]>();
  for (const row of rows) {
    const date = new Date(row.time);
    const key = grain === "day" ? row.time : grain === "week" ? row.time - mod(date.getUTCDay() - 1, 7) * DAY : Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    const group = groups.get(key) ?? []; group.push(row); groups.set(key, group);
  }
  return [...groups.values()].map(group => {
    const totals = promotionTotals(group), start = group[0].time, end = group.at(-1)!.time + DAY;
    return { ...totals, start, end, time: (start + end) / 2, days: group.length,
      others: totals.comparable && totals.totalOrders !== null && totals.adOrders !== null && totals.adOrders <= totals.totalOrders ? totals.totalOrders - totals.adOrders : null,
      on: group.filter(d => d.participation === true).length, off: group.filter(d => d.participation === false).length, unknown: group.filter(d => d.participation === null).length };
  });
}
