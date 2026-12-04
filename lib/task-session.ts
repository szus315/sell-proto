"use client";
import { useSyncExternalStore } from "react";
import {
  makeStore,
  record,
  type Task,
  type Store,
  type Run,
  typeOf,
  available,
  fullRange,
} from "./task-demo";
const initial = makeStore("demo", "Демо-магазин", false);
let data: Store[] = [initial];
let current = "demo";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const serverSnapshot = [initial];
export const useStores = () =>
  useSyncExternalStore(
    subscribe,
    () => data,
    () => serverSnapshot,
  );
export const selected = () => current;
export function pick(id: string) {
  current = id;
  data = [...data];
  emit();
}
function update(id: string, fn: (s: Store) => Store) {
  data = data.map((s) => (s.id === id ? fn(s) : s));
  emit();
}
export function save(id: string, j: Task) {
  update(id, (s) => {
    const existing = s.jobs.find((t) => t.id === j.id);
    if (!existing && (!available(typeOf(j.type), s) || typeOf(j.type).builtin))
      return s;
    return {
      ...s,
      jobs: existing
        ? s.jobs.map((t) => (t.id === j.id ? j : t))
        : [j, ...s.jobs],
    };
  });
}
export function remove(id: string, j: Task) {
  if (!typeOf(j.type).builtin)
    update(id, (s) => ({ ...s, jobs: s.jobs.filter((t) => t.id !== j.id) }));
}
export function plugins(id: string) {
  update(id, (s) => ({ ...s, plugins: !s.plugins }));
}
function simulate(id: string, r: Run, index: number, fail = false) {
  const change = (status: number) =>
    update(id, (s) => ({
      ...s,
      now: Math.max(s.now, r.time + (status === 1 ? 1000 : 10000)),
      runs: s.runs.map((x) =>
        x.id === r.id
          ? {
              ...x,
              status,
              end: status === 1 ? null : r.time + 10000,
              count: status === 2 ? 37 + index : 0,
              error:
                status === 4
                  ? "Ozon API: превышено время ожидания ответа."
                  : "",
            }
          : x,
      ),
    }));
  setTimeout(() => change(1), 450 + index * 110);
  setTimeout(() => change(fail ? 4 : 2), 1800 + index * 320);
}
export function launch(id: string, j: Task, period: string, reason = 1) {
  const s = data.find((x) => x.id === id)!;
  if (!available(typeOf(j.type), s)) return;
  const t = s.now + 1000,
    r = record(j, t, 0, reason, period, 0);
  update(id, (x) => ({ ...x, now: t, runs: [r, ...x.runs] }));
  simulate(id, r, 0);
  return r.id;
}
export function connect(name: string) {
  const id = crypto.randomUUID(),
    s = makeStore(id, name, true);
  s.runs = s.runs.map((r) => ({
    ...r,
    range: fullRange(
      s.jobs.find((j) => j.id === r.task)!,
      r.time,
    ),
  }));
  data = [...data, s];
  pick(id);
  s.runs.forEach((r, i) => simulate(id, r, i, i === 2));
}
