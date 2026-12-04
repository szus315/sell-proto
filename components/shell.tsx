"use client";
import { useState, useEffect } from "react";
import {
  Layers3,
  PanelsTopLeft,
  ShoppingBag,
  ChartNoAxesCombined,
  Package,
  RefreshCw,
  Cable,
  ShieldCheck,
  PanelLeft,
  ChevronRight,
  SquareStack,
  BookOpen,
  Store,
  Hexagon,
  LibraryBig,
  LayoutGrid,
  Component,
  Tag,
  Box,
} from "lucide-react";
import { Gallery, patterns } from "./patterns";
import { Settings, Resources, Operations } from "./operational";
import { Analytics, Orders, Extra } from "./data-pages";
import { Foundations, Catalog } from "./catalog";
import { Button } from "./primitives";
import { ListChecks } from "lucide-react";
import { TaskConsole } from "./task-console";
import { Procurement } from "./procurement";
import { Products } from "./products";
import { Sun, Moon, CalendarDays, Settings2, Boxes } from "lucide-react";
const procNav = [
  ["dashboard", "Дашборд", PanelsTopLeft],
  ["products", "Товары", Boxes],
  ["orders", "План", CalendarDays],
  ["tasks", "Действия", ListChecks],
  ["procurement", "Закупки", Package],
  ["analytics", "Анализы", ChartNoAxesCombined],
  ["settings", "Настройки", Settings2],
] as const;
const nav = [
  ["dashboard", "Дашборд", PanelsTopLeft],
  ["orders", "Заказы", ShoppingBag],
  ["analytics", "Экономика", ChartNoAxesCombined],
  ["procurement", "Закупки", Package],
  ["operations", "Синхронизация", RefreshCw],
  ["tasks", "Задачи", ListChecks],
  ["settings", "Подключение", Cable],
  ["resources", "Администрирование", ShieldCheck],
] as const;
const dsTabs = [
  ["system", "Page Patterns", LayoutGrid],
  ["foundations", "Foundations", Layers3],
  ["components", "Components", Component],
] as const;
export function Shell() {
  const [page, setPage] = useState("procurement"),
    [sub, setSub] = useState(""),
    [light, setLight] = useState(false),
    [fold, setFold] = useState(false);
  useEffect(() => {
    const read = () => {
      const [v, s = ""] = (window.location.hash.slice(1) || "procurement").split("/");
      setPage([...nav, ...procNav, ...dsTabs].some((t) => t[0] === v) ? v : "system");
      setSub(s);
      window.scrollTo(0, 0);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const ds = dsTabs.some((t) => t[0] === page),
    app = page === "procurement" || page === "products",
    name = ds
      ? "Design System"
      : patterns.find((x) => x.id === page)?.label ||
        [...procNav, ...nav].find((x) => x[0] === page)?.[1];
  return (
    <div
      className={
        "shell " +
        (fold ? "fold " : "") +
        (app ? "proc-shell " : "") +
        (light && app ? "proc-light" : "")
      }
    >
      <aside className="sidebar">
        <a
          className="brand"
          aria-label="SellCenter Design System"
          href="#system"
        >
          <span className="logo">
            <Layers3 strokeWidth={2.5} />
          </span>
          <b>SellCenter</b>
        </a>
        <div className="workspace-box">
          <span className="store">
            <Store size={16} />
          </span>
          <div>
            <strong>Рабочее пространство</strong>
            <small>Демо-магазин</small>
          </div>
        </div>
        <div className="nav-label">РАБОЧАЯ ОБЛАСТЬ</div>
        <nav>
          {(app ? procNav : nav).map(([id, n, I]) => (
            <a
              key={id}
              className={page === id ? "selected" : ""}
              aria-current={page === id ? "page" : undefined}
              aria-label={n}
              title={n}
              href={"#" + id}
            >
              <I size={17} />
              <span>{n}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {!app && (
            <>
              <div className="nav-label">БИБЛИОТЕКА</div>
              <nav>
                <a
                  href="#system"
                  className={ds ? "selected" : ""}
                  aria-current={ds ? "page" : undefined}
                  aria-label="Design System"
                  title="Design System"
                >
                  <SquareStack size={17} />
                  <span>Design System</span>
                </a>
              </nav>
            </>
          )}
          <div className="account">
            <span className="avatar">АК</span>
            <div>
              <strong>Алексей Козлов</strong>
              <small>Администратор</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header>
          <div className="row">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Свернуть или развернуть меню"
              onClick={() => setFold(!fold)}
            >
              <PanelLeft />
            </Button>
            <i className="divider" />
            <span className="crumb">
              {app ? (
                <>
                  <b className="pc-crumb-brand">SellCenter</b>
                  <span className="pc-crumb-space">Рабочее пространство</span>
                </>
              ) : (
                "Рабочее пространство"
              )}
            </span>
            <ChevronRight size={13} />
            <strong>{name}</strong>
          </div>
          <div className="row">
            {app && (
              <button
                className="pc-icon"
                aria-label="Сменить тему"
                onClick={() => setLight(!light)}
              >
                {light ? <Moon size={16} /> : <Sun size={16} />}
              </button>
            )}
            <span className="env">
              <i />
              Демо-среда
            </span>
          </div>
        </header>
        <main>
          {page === "procurement" ? (
            <Procurement />
          ) : page === "products" ? (
            <Products sub={sub} />
          ) : ds ? (
            <>
              <section className="hero">
                <div className="hero-art" />
                <div className="hero-copy">
                  <div className="eyebrow">
                    <span className="tiny-rule" /> SELLCENTER DESIGN SYSTEM
                  </div>
                  <h1>Graphite &amp; Copper</h1>
                  <p>Визуальный язык, компоненты и паттерны SellCenter.</p>
                  <div className="hero-meta">
                    <span>
                      <Tag size={12} /> v1.0.0
                    </span>
                    <i />
                    <span>
                      <Box size={13} /> 5 паттернов
                    </span>
                    <i />
                    <span>
                      <span className="dot" /> Стабильная версия
                    </span>
                  </div>
                </div>
              </section>
              <div className="tabs ds-tabs">
                {dsTabs.map(([id, n, I]) => (
                  <a
                    className={page === id ? "active" : ""}
                    key={id}
                    href={"#" + id}
                  >
                    <I size={15} />
                    {n}
                  </a>
                ))}
              </div>
              {page === "system" ? (
                <Gallery />
              ) : page === "foundations" ? (
                <Foundations />
              ) : (
                <Catalog />
              )}
              <footer>
                <span>
                  <LibraryBig size={13} /> SellCenter Design System
                </span>
                <span className="mono">v1.0.0</span>
              </footer>
            </>
          ) : page === "tasks" ? (
            <TaskConsole />
          ) : page === "settings" ? (
            <Settings />
          ) : page === "resources" ? (
            <Resources />
          ) : page === "operations" ? (
            <Operations />
          ) : page === "analytics" ? (
            <Analytics />
          ) : page === "orders" ? (
            <Orders />
          ) : (
            <Extra page={page} />
          )}
        </main>
      </div>
    </div>
  );
}
