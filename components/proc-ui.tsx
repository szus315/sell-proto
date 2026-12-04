"use client";
import { useState, type ReactNode } from "react";
import {
  Search,
  X,
  MoreHorizontal,
  Check,
  ChevronDown,
  Box,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import { statuses } from "@/lib/procurement";
export function Modal({
  title,
  desc,
  children,
  close,
  wide = false,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={"pc-modal " + (wide ? "wide" : "")}
      >
        <div className="pc-modal-heading">
          <div>
            <DialogTitle>{title}</DialogTitle>
            {desc && <DialogDescription>{desc}</DialogDescription>}
          </div>
          <button className="pc-icon" onClick={close} aria-label="Закрыть">
            <X size={17} />
          </button>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function Menu({
  options,
  label = "Действия",
  trigger,
}: {
  options: [string, () => void][];
  label?: string;
  trigger?: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        className={trigger ? "pc-btn" : "pc-icon"}
      >
        {trigger || <MoreHorizontal size={18} />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          {options.map(([s, fn]) => (
            <DropdownMenuItem key={s} onClick={fn}>
              {s}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Поиск по названию или SKU…",
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="pc-search">
      <Search size={15} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="pc-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Num({
  value,
  onChange,
  label,
  min = 0,
  step = "any",
  disabled = false,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  step?: string;
  disabled?: boolean;
}) {
  return (
    <input
      aria-label={label}
      type="number"
      min={min}
      step={step}
      disabled={disabled}
      value={value}
      onChange={(e) =>
        onChange(
          Math.max(
            min,
            step === "1" ? Math.floor(+e.target.value) : +e.target.value,
          ),
        )
      }
    />
  );
}
export function Sel({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: string[];
  onChange: (s: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
}
export function Badge({ s }: { s: string }) {
  return (
    <span className={"pc-status status-" + statuses.indexOf(s)}>
      <i />
      {s}
    </span>
  );
}
export function Identity({
  name,
  sub,
  img,
}: {
  name: string;
  sub?: string;
  img?: string;
}) {
  return (
    <span className="pc-id">
      {img ? (
        <img alt="" src={img} />
      ) : (
        <span className="pc-fallback">
          <Box size={18} />
        </span>
      )}
      <span>
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}
export function Grid({
  heads,
  children,
}: {
  heads: string[];
  children: ReactNode;
}) {
  return (
    <div className="pc-scroll">
      <table className="pc-grid">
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
export function Empty() {
  return <div className="pc-empty">Нет позиций для отображения</div>;
}
export function SaveBar({
  close,
  save,
  label = "Сохранить",
  disabled = false,
}: {
  close: () => void;
  save: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <div className="pc-save">
      <button className="pc-btn" onClick={close}>
        Отмена
      </button>
      <button className="pc-primary" disabled={disabled} onClick={save}>
        <Check size={15} />
        {label}
      </button>
    </div>
  );
}
export function TextForm({
  title,
  initial = "",
  close,
  save,
}: {
  title: string;
  initial?: string;
  close: () => void;
  save: (s: string) => void;
}) {
  const [s, set] = useState(initial);
  return (
    <Modal title={title} close={close}>
      <Field label="Название">
        <input autoFocus value={s} onChange={(e) => set(e.target.value)} />
      </Field>
      <SaveBar close={close} disabled={!s.trim()} save={() => save(s.trim())} />
    </Modal>
  );
}
export function Filter({
  label,
  value,
  options,
  change,
  icon,
}: {
  label: string;
  value: string;
  options: string[];
  change: (s: string) => void;
  icon?: ReactNode;
}) {
  return (
    <Menu
      label={label}
      trigger={
        <>
          {icon}
          {value || label}
          <ChevronDown size={13} />
        </>
      }
      options={["", ...options].map((s) => [s || "Все", () => change(s)])}
    />
  );
}
