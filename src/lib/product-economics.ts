import { PERIOD_START, PERIOD_DAYS, type Product } from "../../lib/products";
import type { ProductPeriod } from "../components/product-period";

export type Method = { mode: "actual" | "forecast"; basis: "order" | "sale" };
export const expenses = [
  { id: "commission", label: "Комиссия площадки", color: "#bc815d", parts: ["Комиссия за продажу"] },
  { id: "acquiring", label: "Эквайринг", color: "#b59d75", parts: ["Обработка платежей"] },
  { id: "logistics", label: "Логистика", color: "#7d92ac", parts: ["Обработка отправления", "Перевозка"] },
  { id: "delivery", label: "Доставка до места выдачи", color: "#8e82aa", parts: ["Последняя миля"] },
  { id: "returns", label: "Логистика возвратов", color: "#ac8494", parts: ["Обратная перевозка", "Обработка возврата"] },
  { id: "other", label: "Прочие применимые расходы", color: "#8d969b", parts: ["Хранение", "Приёмка"] },
  { id: "cost", label: "Себестоимость", color: "#c6aa78", parts: ["Закупочная стоимость", "Доставка на склад"] },
  { id: "ads", label: "Реклама", color: "#db8e59", parts: ["Оплата за клик", "Оплата за заказ"] },
] as const;
export type ExpenseId = typeof expenses[number]["id"];
export type Expense = { amount: number | null; parts: { label: string; amount: number | null }[] };
export type Economics = { revenue: number; sold: number; costs: Record<ExpenseId, Expense> };
const dayMs = 86400000;
const epoch = Date.UTC(PERIOD_START.getFullYear(), PERIOD_START.getMonth(), PERIOD_START.getDate());
export const periodDays = (period: ProductPeriod) => Math.round((Date.parse(period.end) - Date.parse(period.start)) / dayMs) + 1;
export function previousPeriod(period: ProductPeriod): ProductPeriod {
  const end = Date.parse(period.start) - dayMs;
  return { start: new Date(end - (periodDays(period) - 1) * dayMs).toISOString().slice(0, 10), end: new Date(end).toISOString().slice(0, 10) };
}

// Daily mock ledger: overlapping ranges reuse the same records. The default
// actual/sale period reconciles with the product list's sales and revenue.
export function economics(p: Product, period: ProductPeriod, method: Method): Economics {
  let sold = 0;
  const start = Math.round((Date.parse(period.start) - epoch) / dayMs);
  for (let i = 0; i < periodDays(period); i++) {
    const day = start + i + (method.basis === "order" ? 2 : 0);
    const actual = day >= 0 && day < PERIOD_DAYS
      ? p.daily[day]
      : Math.max(0, Math.round(p.previousSales / PERIOD_DAYS * (1 + 0.18 * Math.sin(day + p.id))));
    sold += method.mode === "forecast" ? Math.round(actual * 1.06) : actual;
  }
  const unitPrice = p.sales ? p.revenue / p.sales : (p.sellerPrice ?? p.showcasePrice ?? 0) * 0.94;
  const revenue = Math.round(unitPrice * sold);
  const index = p.id - 1840;
  const rates: Record<ExpenseId, number> = {
    commission: 0.18, acquiring: 0.015, logistics: 0.075,
    delivery: 0.025, returns: 0.018, other: 0.012,
    cost: index === 9 ? 0.78 : 0.43,
    ads: p.revenue ? p.ads / p.revenue : 0,
  };
  const costs = Object.fromEntries(expenses.map((category) => {
    const unknown = category.id === "cost" && index === 5 ||
      category.id === "logistics" && index === 10 && method.mode === "actual";
    const amount = unknown ? null : Math.round(revenue * rates[category.id]);
    const first = amount === null ? null : Math.round(amount * 0.72);
    return [category.id, {
      amount,
      parts: category.parts.map((label, i) => ({
        label,
        amount: amount === null ? null : category.parts.length === 1 ? amount : i === 0 ? first : amount - first!,
      })),
    }];
  })) as Record<ExpenseId, Expense>;
  return { revenue, sold, costs };
}

export function totals(data: Economics, excluded: ReadonlySet<ExpenseId> = new Set()) {
  const included = expenses.filter((item) => !excluded.has(item.id));
  const complete = included.every((item) => data.costs[item.id].amount !== null);
  const knownCosts = included.reduce((sum, item) => sum + (data.costs[item.id].amount ?? 0), 0);
  const profit = complete ? data.revenue - knownCosts : null;
  const cost = data.costs.cost.amount;
  return {
    profit, knownCosts, complete,
    margin: profit !== null && data.revenue > 0 ? profit / data.revenue * 100 : null,
    roi: profit !== null && !excluded.has("cost") && cost !== null && cost > 0 ? profit / cost * 100 : null,
  };
}
export const amountLabel = (value: number | null, unit = false) => value === null ? "—" :
  new Intl.NumberFormat("ru-RU", { maximumFractionDigits: unit ? 2 : 0 }).format(value) + " ₽";
export const ratioLabel = (value: number | null) => value === null ? "—" :
  new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(value) + "%";
export const shareOf = (amount: number | null, revenue: number) => amount === null || revenue <= 0 ? null : amount / revenue * 100;
