import type { Product } from "../../lib/products";
import type { ProductPeriod } from "../components/product-period";
import type { Rival } from "./product-competitors";
import { DAY } from "./product-dynamics";

export type SearchObservation = { time: number; depth: number } & (
  { kind: "found"; position: number } | { kind: "outside" } | { kind: "unknown" }
);
export type SearchPhrase = { id: string; label: string };
export type SearchSummary = { latest: SearchObservation | null; change: number | null; presence: number | null; knownTop10: number; observations: number };
export type SearchPeriodData = {
  history: Record<string, Record<string, SearchObservation[]>>;
  summaries: Record<string, Record<string, SearchSummary>>;
};
export type SearchDataset = { phrases: SearchPhrase[]; current: SearchPeriodData; previous: SearchPeriodData; previousPeriod: ProductPeriod };
export type SearchMetric = { value: number | null; eligible: string[] };
const firstDay = Date.UTC(2026, 8, 1);
const lastDay = Date.UTC(2026, 11, 3);
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

export function topResult(observation: SearchObservation | null, top: number): boolean | null {
  if (!observation || observation.kind === "unknown") return null;
  if (observation.kind === "found") return observation.position <= top;
  return observation.depth >= top ? false : null;
}
export function positionLabel(observation: SearchObservation | null) {
  return !observation || observation.kind === "unknown" ? "Нет данных" : observation.kind === "outside" ? `>${observation.depth}` : String(observation.position);
}
export function positionDetail(observation: SearchObservation | null) {
  if (!observation || observation.kind === "unknown") return "Нет данных о позиции";
  const date = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(observation.time);
  return `${observation.kind === "found" ? `Позиция ${observation.position}` : `Не найден в первых ${observation.depth} результатах`} · ${date} UTC · глубина ${observation.depth}`;
}
export function positionColor(observation: SearchObservation | null) {
  if (!observation || observation.kind === "unknown") return "var(--muted)";
  if (observation.kind === "outside") return "color-mix(in srgb, var(--error) 11%, var(--card))";
  if (observation.position <= 3) return "color-mix(in srgb, var(--success) 32%, var(--card))";
  if (observation.position <= 10) return "color-mix(in srgb, var(--success) 17%, var(--card))";
  if (observation.position <= 20) return "color-mix(in srgb, var(--warning) 20%, var(--card))";
  return "color-mix(in srgb, var(--error) 20%, var(--card))";
}
export function summarizeSearch(observations: SearchObservation[]): SearchSummary {
  const known = observations.filter((o) => o.kind !== "unknown");
  const numeric = observations.filter((o): o is SearchObservation & { kind: "found"; position: number } => o.kind === "found");
  const top10 = observations.map((o) => topResult(o, 10)).filter((v): v is boolean => v !== null);
  return {
    latest: known.at(-1) ?? observations.at(-1) ?? null,
    change: numeric.length >= 2 ? numeric[0].position - numeric.at(-1)!.position : null,
    presence: top10.length ? top10.filter(Boolean).length / top10.length * 100 : null,
    knownTop10: top10.length, observations: observations.length,
  };
}
function observe(product: Product, rival: Rival, phraseIndex: number, day: number, slot: number): SearchObservation {
  const offset = Math.round((day - lastDay) / DAY);
  const phase = mod(offset + rival.index * 3 + phraseIndex * 5, 29);
  const depth = [5, 10, 20, 50, 100][mod(Math.floor(offset / 5) + phraseIndex + rival.index + slot, 5)];
  const time = day + (slot === 0 ? 10 : 18) * 3600000;
  const unavailable = day < firstDay || day > lastDay || mod(offset + rival.index + phraseIndex, 17) === 0 || mod(offset * 2 + rival.index + phraseIndex + slot, 37) === 0;
  if (unavailable || product.id === 1850 && phraseIndex === 6) return { time, depth, kind: "unknown" };
  const leader = rival.index === phraseIndex % 16 + 1;
  const base = rival.own ? [5, 8, 16, 55, 28, 9, 80][phraseIndex] : 8 + mod(rival.index * 7 + phraseIndex * 11, 83);
  const trend = phraseIndex % 3 === 0 ? -offset * 0.3 : phraseIndex % 3 === 1 ? offset * 0.3 : 0;
  const position = leader ? 1 + mod(Math.floor(offset / 7) + slot, 3) : Math.max(1, Math.round(base + trend + Math.sin(offset * 0.35 + rival.index) * 3 + slot));
  if (position > depth || phase === 12 || phase === 13) return { time, depth, kind: "outside" };
  return { time, depth, kind: "found", position };
}
function periodData(product: Product, rivals: Rival[], phrases: SearchPhrase[], period: ProductPeriod): SearchPeriodData {
  const history: SearchPeriodData["history"] = {}, summaries: SearchPeriodData["summaries"] = {};
  for (const [phraseIndex, phrase] of phrases.entries()) {
    history[phrase.id] = {}; summaries[phrase.id] = {};
    for (const rival of rivals) {
      const observations: SearchObservation[] = [];
      for (let day = Date.parse(period.start); day <= Date.parse(period.end); day += DAY) {
        observations.push(observe(product, rival, phraseIndex, day, 0), observe(product, rival, phraseIndex, day, 1));
      }
      history[phrase.id][rival.id] = observations;
      summaries[phrase.id][rival.id] = summarizeSearch(observations);
    }
  }
  return { history, summaries };
}
export function searchDataset(product: Product, rivals: Rival[], period: ProductPeriod): SearchDataset {
  const name = product.name.split(",")[0];
  const short = product.name.split(" ").slice(0, 2).join(" ");
  const labels = [...new Set([name, short, product.article.replaceAll("-", " "), `${short} купить`, `${short} для проекта`, `${name} оригинал`, `${short} в наличии`])];
  const phrases = product.id === 1863 ? [] : labels.map((label, index) => ({ id: `q${index}`, label }));
  const days = Math.round((Date.parse(period.end) - Date.parse(period.start)) / DAY) + 1;
  const previousPeriod = { start: new Date(Date.parse(period.start) - days * DAY).toISOString().slice(0, 10), end: new Date(Date.parse(period.start) - DAY).toISOString().slice(0, 10) };
  return { phrases, current: periodData(product, rivals, phrases, period), previous: periodData(product, rivals, phrases, previousPeriod), previousPeriod };
}
export function searchMetrics(data: SearchPeriodData, phrases: SearchPhrase[]) {
  const countTop = (top: number): SearchMetric => {
    const known = phrases.map((phrase) => ({ id: phrase.id, result: topResult(data.summaries[phrase.id].own.latest, top) })).filter((v) => v.result !== null);
    return { value: known.length ? known.filter((v) => v.result).length : null, eligible: known.map((v) => v.id) };
  };
  const eligible = phrases.filter((phrase) => data.summaries[phrase.id].own.presence !== null);
  return {
    top10: countTop(10), top50: countTop(50),
    presence: { value: eligible.length ? eligible.reduce((sum, phrase) => sum + data.summaries[phrase.id].own.presence!, 0) / eligible.length : null, eligible: eligible.map((p) => p.id) },
  };
}
export function searchOrder(a: Rival, b: Rival, summaries: Record<string, SearchSummary>) {
  const av = summaries[a.id].latest, bv = summaries[b.id].latest;
  const group = (o: SearchObservation | null) => o?.kind === "found" ? 0 : o?.kind === "outside" ? 1 : 2;
  return group(av) - group(bv) || (av?.kind === "found" && bv?.kind === "found" ? av.position - bv.position : 0) || a.index - b.index;
}
export function defaultSearchSelection(rivals: Rival[], summaries: Record<string, SearchSummary>) {
  return ["own", ...rivals.filter((r) => !r.own && summaries[r.id].latest?.kind === "found").sort((a, b) => searchOrder(a, b, summaries)).slice(0, 3).map((r) => r.id)];
}
export type SearchDay = { time: number; observations: Record<string, SearchObservation> };
export function dailySearch(history: Record<string, SearchObservation[]>): SearchDay[] {
  const days = new Map<number, SearchDay>();
  for (const [id, observations] of Object.entries(history)) for (const observation of observations) {
    const time = Math.floor(observation.time / DAY) * DAY;
    const day = days.get(time) ?? { time, observations: {} };
    if (!day.observations[id] || day.observations[id].time < observation.time) day.observations[id] = observation;
    days.set(time, day);
  }
  return [...days.values()].sort((a, b) => a.time - b.time);
}
