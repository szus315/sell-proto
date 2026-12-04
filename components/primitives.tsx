"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Box, X, CalendarDays, MoreHorizontal } from "lucide-react";
import { Button } from "./ui/button";
export { Button };
export function ResourceIdentity({ name }: { name: string }) {
  return (
    <span className="row">
      <span className="pattern-icon">
        <Box size={16} />
      </span>
      <strong className="resource-name">{name}</strong>
    </span>
  );
}
export function Title({
  name,
  desc,
  action,
}: {
  name: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{name}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}
export function Status({
  children,
  tone = "good",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return (
    <span className={"status " + tone}>
      <i />
      {children}
    </span>
  );
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map((t) => (
        <button
          className={value === t ? "active" : ""}
          aria-pressed={value === t}
          key={t}
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
export const periods = ["День", "Неделя", "Месяц"];
export const ranges = [
  "28 ноября 2026",
  "22–28 ноября 2026",
  "1–28 ноября 2026",
];
export function Period({
  value,
  change,
}: {
  value: number;
  change: (n: number) => void;
}) {
  return (
    <div className="row wrap">
      <div className="seg">
        {periods.map((x, i) => (
          <button
            key={x}
            className={value === i ? "chosen" : ""}
            aria-pressed={value === i}
            onClick={() => change(i)}
          >
            {x}
          </button>
        ))}
      </div>
      <span className="date">
        <CalendarDays size={15} />
        {ranges[value]}
      </span>
    </div>
  );
}
export function Metrics({
  items,
}: {
  items: [string, string, ("good" | "bad" | "neutral")?][];
}) {
  return (
    <div className="metrics">
      {items.map(([k, v, tone]) => (
        <div key={k}>
          <small>{k}</small>
          <strong className={tone}>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Table({
  heads,
  children,
}: {
  heads: string[];
  children: ReactNode;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Modal({
  title,
  sheet = false,
  close,
  children,
}: {
  title: string;
  sheet?: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const el = ref.current;
    const opener = document.activeElement;
    el?.showModal();
    return () => {
      el?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog
      aria-labelledby={id}
      ref={ref}
      className={sheet ? "sheet" : "modal"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="overlay-title">
        <h2 id={id}>{title}</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Закрыть"
          onClick={close}
        >
          <X />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
export function Menu({ options }: { options: [string, () => void][] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details
      className="menu"
      ref={ref}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node) && ref.current)
          ref.current.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && ref.current) ref.current.open = false;
      }}
    >
      <summary aria-label="Действия">
        <MoreHorizontal size={17} />
      </summary>
      <div>
        {options.map(([l, f]) => (
          <button
            key={l}
            onClick={() => {
              if (ref.current) ref.current.open = false;
              f();
            }}
          >
            {l}
          </button>
        ))}
      </div>
    </details>
  );
}
export const fmt = (n: number) => n.toLocaleString("ru-RU");
export const rub = (n: number) => fmt(n) + " ₽";
