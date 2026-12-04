"use client";
import { type ReactNode, useState, useEffect } from "react";
import { Layers, LoaderCircle, Inbox } from "lucide-react";
import {
  Button,
  Status,
  Period,
  Table,
  Tabs,
  Menu,
  Modal,
  Metrics,
  ResourceIdentity,
} from "./primitives";
function Spec({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="panel padded spec">
      <h3>{name}</h3>
      {children}
    </section>
  );
}
const colors = [
  ["Background", "--background"],
  ["Sidebar", "--sidebar"],
  ["Surface", "--card"],
  ["Elevated", "--elevated"],
  ["Muted", "--muted"],
  ["Border", "--border"],
  ["Text", "--foreground"],
  ["Secondary", "--sub"],
  ["Muted text", "--muted-foreground"],
  ["Primary", "--primary"],
  ["On primary", "--primary-foreground"],
  ["Copper", "--copper"],
  ["Selected", "--selected"],
  ["Success", "--success"],
  ["Warning", "--warning"],
  ["Error", "--error"],
];
export function Foundations() {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setValues(
      Object.fromEntries(
        colors.map(([, token]) => [
          token,
          style.getPropertyValue(token).trim(),
        ]),
      ),
    );
  }, []);
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Основы системы</h2>
          <p>Семантические токены и базовые правила интерфейса.</p>
        </div>
      </div>
      <h3 className="subhead">Цветовая палитра</h3>
      <div className="swatches">
        {colors.map(([n, c]) => (
          <div key={n}>
            <i style={{ background: `var(${c})` }} />
            <strong>{n}</strong>
            <code>{values[c]}</code>
            <code>{c}</code>
          </div>
        ))}
      </div>
      <div className="spec-grid">
        <Spec name="Типографика">
          <div className="type-sample">
            <h1>Заголовок страницы</h1>
            <code>24 / 600</code>
          </div>
          <div className="type-sample">
            <h2>Название секции</h2>
            <code>16 / 600</code>
          </div>
          <div className="type-sample">
            Основной текст<code>14 / 400</code>
          </div>
          <small>Вторичный текст · 12 / 400</small>
        </Spec>
        <Spec name="Отступы">
          <div className="scale">
            {[4, 8, 12, 16, 24, 32].map((n) => (
              <div key={n}>
                <b style={{ height: n }} />
                <code>{n}</code>
              </div>
            ))}
          </div>
        </Spec>
        <Spec name="Радиусы">
          <div className="scale">
            {[4, 6, 8, 12].map((n) => (
              <div key={n}>
                <i style={{ borderRadius: n }} />
                <code>{n} px</code>
              </div>
            ))}
          </div>
        </Spec>
        <Spec name="Иерархия поверхностей">
          <div className="scale">
            {colors.slice(0, 4).map(([n, c]) => (
              <div key={n}>
                <i style={{ background: `var(${c})` }} />
                <code>{n}</code>
              </div>
            ))}
          </div>
        </Spec>
        <Spec name="Размеры иконок">
          <div className="scale">
            {[12, 16, 20, 24].map((n) => (
              <div key={n}>
                <Layers size={n} />
                <code>{n} px</code>
              </div>
            ))}
          </div>
        </Spec>
      </div>
    </>
  );
}
export function Catalog() {
  const [per, P] = useState(1),
    [tab, T] = useState("Обзор"),
    [modal, M] = useState(""),
    [note, N] = useState(""),
    [enabled, E] = useState(true),
    [checked, C] = useState(true);
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Компоненты</h2>
          <p>Рабочие примитивы и состояния интерфейса.</p>
        </div>
      </div>
      <div className="spec-grid">
        <Spec name="Кнопки">
          <div className="row wrap">
            {(
              [
                "default",
                "secondary",
                "outline",
                "ghost",
                "destructive",
              ] as const
            ).map((v, i) => (
              <Button
                key={v}
                variant={v}
                onClick={() =>
                  N(
                    ["Сохранено", "Готово", "Выбрано", "Отменено", "Удалено"][
                      i
                    ],
                  )
                }
              >
                {["Сохранить", "Применить", "Выбрать", "Отмена", "Удалить"][i]}
              </Button>
            ))}
            <Button disabled>Недоступно</Button>
          </div>
          <small role="status">{note}</small>
        </Spec>
        <Spec name="Поля и выбор">
          <div className="row wrap">
            <input aria-label="Название" placeholder="Название ресурса" />
            <select aria-label="Источник">
              <option>Каталог</option>
              <option>Финансы</option>
            </select>
            <label className="check">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => C(e.target.checked)}
              />
              Выбран
            </label>
            <label className="check">
              <input
                className="switch"
                role="switch"
                type="checkbox"
                checked={enabled}
                onChange={(e) => E(e.target.checked)}
              />
              Активен
            </label>
          </div>
        </Spec>
        <Spec name="Статусы">
          <div className="row wrap">
            <Status>Успешно</Status>
            <Status tone="warn">Выполняется</Status>
            <Status tone="bad">Ошибка</Status>
            <Status tone="neutral">Не запускался</Status>
          </div>
        </Spec>
        <Spec name="Период">
          <Period value={per} change={P} />
        </Spec>
        <Spec name="Линейные вкладки">
          <Tabs items={["Обзор", "История"]} value={tab} onChange={T} />
          <small>
            {tab === "Обзор"
              ? "Доступно 6 источников"
              : "Последний запуск: 10:42"}
          </small>
        </Spec>
        <Spec name="Окна и меню">
          <div className="row">
            <Button variant="outline" onClick={() => M("Диалог")}>
              Диалог
            </Button>
            <Button variant="outline" onClick={() => M("Боковая панель")}>
              Боковая панель
            </Button>
            <Menu options={[["Настройки", () => M("Настройки")]]} />
          </div>
        </Spec>
        <Spec name="Сводные показатели">
          <Metrics
            items={[
              ["Товары", "61"],
              ["Заказы", "654"],
            ]}
          />
        </Spec>
        <Spec name="Строка ресурса">
          <div className="between">
            <ResourceIdentity name="Каталог Ozon" />
            <code>ozon.catalog</code>
            <Status>Включён</Status>
          </div>
        </Spec>
        <Spec name="Таблица">
          <Table heads={["Источник", "Последний запуск"]}>
            <tr>
              <td>Каталог</td>
              <td>10:42</td>
            </tr>
          </Table>
        </Spec>
        <Spec name="Состояния">
          <small className="row">
            <LoaderCircle className="spin" size={15} />
            Загрузка данных
          </small>
          <small className="row">
            <Inbox size={15} />
            Нет доступных записей
          </small>
          <Status tone="bad">Не удалось загрузить данные</Status>
        </Spec>
      </div>
      {modal && (
        <Modal
          title={modal}
          sheet={modal === "Боковая панель"}
          close={() => M("")}
        >
          <p>Параметры ресурса</p>
          <label>
            Название
            <input defaultValue="Каталог Ozon" />
          </label>
          <Button
            onClick={() => {
              M("");
              N("Изменения приняты");
            }}
          >
            Готово
          </Button>
        </Modal>
      )}
    </>
  );
}
