import type { Product } from "../../lib/products";
import type { Rival } from "./product-competitors";

export type MonitoringItem = {
  sku: string; name: string; img: string; tracked: boolean; enrolled: boolean;
  hidden: boolean; recommended: boolean; reason?: string;
  available: boolean | null; overseas?: boolean;
  positions: { phrase: string; position: number }[];
};
export type MonitoringPhrase = { label: string; active: boolean };
export function initialMonitoring(rivals: Rival[]): MonitoringItem[] {
  return rivals.filter(r => !r.own).map((r, i) => ({
    sku: r.sku, name: r.name, img: r.img, tracked: i < 14, enrolled: true,
    hidden: false, recommended: true, reason: "Совпадают назначение и основные характеристики товара.",
    available: i % 7 === 0 ? null : i % 5 !== 0, overseas: i % 4 === 0 ? true : undefined, positions: [],
  }));
}
export async function mockCompetitorSearch(p: Product, phrases: string[], attempt: number): Promise<MonitoringItem[]> {
  await new Promise(resolve => setTimeout(resolve, 1100));
  // Deterministic failure fixture, followed by a successful retry.
  if (attempt % 4 === 0) throw new Error("Демонстрационная ошибка поиска. Повторите попытку.");
  return Array.from({ length: 60 }, (_, i) => ({
    sku: String(1928304100 + p.id * 17 + i * 819),
    name: `${p.name} · ${["РадиоМаркет", "ChipLab", "ТехноСклад", "Модуль", "МастерЧип"][i % 5]} ${i + 1}`,
    img: p.img, tracked: false, enrolled: false, hidden: false,
    recommended: i % 3 === 0,
    reason: i % 3 === 0 ? "Совпадают назначение и основные характеристики товара." : undefined,
    available: i % 11 === 0 ? null : i % 7 !== 0,
    overseas: i % 5 === 0 ? true : i % 5 === 1 ? false : undefined,
    positions: phrases.filter((_, n) => n === 0 || (i + n) % 3 === 0).map((phrase, n) => ({ phrase, position: 1 + (i * 7 + n * 13) % 100 })),
  }));
}
