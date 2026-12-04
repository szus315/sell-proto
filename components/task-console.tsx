"use client";
import { useState } from "react";
import { Database, History, Layers3, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "./ui/sheet";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { TooltipProvider } from "./ui/tooltip";
import {
  useStores,
  selected,
  save,
  remove,
  launch,
  connect,
} from "@/lib/task-session";
import {
  newTask,
  sorted,
  typeOf,
  cats,
  type Task,
  type Run,
} from "@/lib/task-demo";
import { Catalog, Manual, SettingsForm } from "./task-forms";
import { Journal, RunInfo, RunRows } from "./task-runs";
import { TaskTable } from "./task-table";
import { ImportView } from "./task-import";
import "./task-console.css";
export function TaskConsole() {
  const stores = useStores(),
    s = stores.find((x) => x.id === selected()) || stores[0];
  const [tab, T] = useState("list"),
    [screen, S] = useState(""),
    [draft, D] = useState<Task | null>(null),
    [runId, R] = useState(""),
    [shop, H] = useState(""),
    [notice, N] = useState("");
  const j = (draft && s.jobs.find((x) => x.id === draft.id)) || draft;
  const rs = j ? sorted(s.runs.filter((r) => r.task === j.id)) : [];
  const run = s.runs.find((r) => r.id === runId);
  const open = (r: Run) => R(r.id);
  const action = (t: Task, v: string) => {
    D(t);
    S(v);
    N("");
  };
  const close = () => S("");
  const titles: Record<string, string> = {
    catalog: "Каталог типов задач",
    create: "Новая задача",
    manual: "Ручной запуск",
    delete: "Удалить задачу?",
    store: "Новый демо-магазин",
  };
  return (
    <TooltipProvider>
      <section className="tc">
        <div className="tc-heading">
          <div>
            <div className="eyebrow">
              <span className="tiny-rule" /> АВТОМАТИЗАЦИЯ
            </div>
            <h1>Задачи</h1>
            <p>Фоновые процессы, расписания и история выполнения.</p>
          </div>
          <Button
            size="lg"
            onClick={() => {
              N("");
              S("catalog");
            }}
          >
            <Plus />
            Создать задачу
          </Button>
        </div>
        <Tabs
          value={tab}
          onValueChange={(v) => {
            T(String(v));
            N("");
          }}
        >
          <TabsList variant="line" className="tc-tabs">
            <TabsTrigger value="list">
              <Layers3 />
              Реестр задач
            </TabsTrigger>
            <TabsTrigger value="log">
              <History />
              Журнал запусков
            </TabsTrigger>
            <TabsTrigger value="import">
              <Database />
              Загрузка магазина
            </TabsTrigger>
          </TabsList>
          {notice && (
            <p role="status" className="tc-notice">
              {notice}
            </p>
          )}
          <TabsContent value="list">
            <TaskTable
              key={s.id}
              s={s}
              edit={(j) => action(j, "sheet")}
              play={(j) => action(j, "manual")}
              detail={open}
              del={(j) => action(j, "delete")}
            />
          </TabsContent>
          <TabsContent value="log">
            <Journal s={s} open={open} />
          </TabsContent>
          <TabsContent value="import">
            <ImportView
              s={s}
              stores={stores}
              add={() => {
                H("");
                S("store");
              }}
              open={open}
            />
          </TabsContent>
        </Tabs>
      </section>
      {screen === "sheet" && j && (
        <Sheet
          open
          onOpenChange={(v) => {
            if (!v) close();
          }}
        >
          <SheetContent className="tc-sheet">
            <div className="eyebrow">КАРТОЧКА ЗАДАЧИ</div>
            <SheetTitle>{j.name}</SheetTitle>
            <SheetDescription>
              {cats[typeOf(j.type).cat]} ·{" "}
              {typeOf(j.type).builtin ? "Встроенная" : "Пользовательская"} ·{" "}
              {j.type}
            </SheetDescription>
            <Tabs defaultValue="settings">
              <TabsList variant="line">
                <TabsTrigger value="settings">Настройки</TabsTrigger>
                <TabsTrigger value="history">История запусков</TabsTrigger>
                <TabsTrigger value="results">Результаты</TabsTrigger>
              </TabsList>
              <TabsContent value="settings">
                <SettingsForm
                  j={j}
                  s={s}
                  onSave={(v) => {
                    save(s.id, v);
                    close();
                    N("Настройки сохранены: " + v.name);
                  }}
                />
              </TabsContent>
              <TabsContent value="history">
                <RunRows runs={rs} open={open} />
              </TabsContent>
              <TabsContent value="results">
                <RunRows
                  runs={rs.filter((r) => [2, 3].includes(r.status))}
                  open={open}
                  result
                />
              </TabsContent>
            </Tabs>
          </SheetContent>
        </Sheet>
      )}
      {titles[screen] && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v) close();
          }}
        >
          <DialogContent className="tc-dialog">
            <div className="eyebrow">
              {screen === "create"
                ? "ШАГ 02 / 02"
                : screen === "catalog"
                  ? "ШАГ 01 / 02"
                  : "ДЕМО-СРЕДА"}
            </div>
            <DialogTitle>{titles[screen]}</DialogTitle>
            {screen === "catalog" && (
              <Catalog
                s={s}
                choose={(k) =>
                  action(newTask(k, crypto.randomUUID(), s.now), "create")
                }
              />
            )}{" "}
            {screen === "create" && draft && (
              <>
                <Button variant="ghost" onClick={() => S("catalog")}>
                  Назад к типам
                </Button>
                <SettingsForm
                  j={draft}
                  s={s}
                  create
                  onSave={(v) => {
                    save(s.id, v);
                    T("list");
                    close();
                    N("Задача создана: " + v.name);
                  }}
                />
              </>
            )}
            {screen === "manual" && j && (
              <Manual
                s={s}
                j={j}
                submit={(range) => {
                  const id = launch(s.id, j, range);
                  close();
                  if (id) R(id);
                }}
              />
            )}
            {screen === "delete" && j && (
              <>
                <p>
                  Удалить «{j.name}» из реестра? История запусков останется в
                  журнале.
                </p>
                <div className="row">
                  <Button
                    variant="destructive"
                    onClick={() => {
                      remove(s.id, j);
                      close();
                      N("Задача удалена");
                    }}
                  >
                    Удалить
                  </Button>
                  <Button variant="outline" onClick={close}>
                    Отмена
                  </Button>
                </div>
              </>
            )}
            {screen === "store" && (
              <form
                className="tc-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!shop.trim()) return;
                  connect(shop.trim());
                  close();
                }}
              >
                <p>
                  Будут созданы встроенные задачи и запущена полная загрузка
                  семи источников. Текущий магазин сохранится.
                </p>
                <label>
                  Название магазина
                  <input
                    required
                    maxLength={64}
                    value={shop}
                    onChange={(e) => H(e.target.value)}
                  />
                </label>
                <Button type="submit" disabled={!shop.trim()}>Подключить магазин</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      )}
      {run && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v) R("");
          }}
        >
          <DialogContent className="tc-dialog">
            <div className="eyebrow">ЖУРНАЛ ВЫПОЛНЕНИЯ</div>
            <DialogTitle>Детали запуска</DialogTitle>
            <RunInfo key={run.id} r={run} />
          </DialogContent>
        </Dialog>
      )}
    </TooltipProvider>
  );
}
