import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bookmark,
  Calculator,
  ChartNoAxesColumn,
  ChevronRight,
  CircleHelp,
  Download,
  FolderOpen,
  Info,
  Trash2,
  X,
} from "lucide-react";
import { Inputs, CitySelect, CostsEditor } from "./Inputs";
import { Results, Report, Rows } from "./Results";
import { MapView } from "./Map";
import { calculate, initial, relocate, distance, type Scenario } from "./model";
import { regions } from "./regions";
import { num, pct, period, rub, short } from "./format";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { guides } from "./guides";
const routeProduct = Math.max(
  0,
  guides.findIndex((g) => location.pathname === "/" + g.slug + "/"),
);

type Saved = { s: Scenario; name: string; date: string; id: string };
type Panel = "edit" | "save" | "map" | "help" | "delete" | "reset" | "report";
const key = "logist:saved:1";
const tabs = [
  ["Калькулятор", Calculator],
  ["Сравнение", ChartNoAxesColumn],
  ["Мои расчёты", FolderOpen],
] as const;
function getSaved(): Saved[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data)
      ? data.filter((v) => Number.isFinite(calculate(v.s).profit))
      : [];
  } catch {
    return [];
  }
}
function Dialog({
  title,
  close,
  children,
  footer,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialogBody">
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Закрыть" className="icon" onClick={close}>
            <X size={21} />
          </button>
        </div>
        <div className="scroll">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </dialog>
  );
}
function Help() {
  return (
    <div className="help">
      <p>
        Модель для предварительного сравнения деревообрабатывающих производств в
        России. Начальные значения иллюстративные, без подключения к базам
        котировок и зарплат. Введите свои данные в «Настроить затраты».
      </p>
      <h3>Как считаем</h3>
      <p>
        Выручка равна объёму выпуска за месяц, умноженному на цену без НДС.
        Предполагаем продажу всей продукции. Прибыль равна выручке за вычетом
        ежемесячных расходов.
      </p>
      <p>
        <b>Рентабельность продаж</b> — доля этой прибыли в выручке. Простая
        окупаемость равна расходам на запуск, делённым на положительную месячную
        прибыль, с округлением вверх. Бюджет используется для проверки
        достаточности средств.
      </p>
      <p>
        Точка безубыточности равна постоянным расходам, делённым на разницу
        между ценой и переменными затратами единицы. К переменным относим сырьё,
        электричество и доставку покупателю. Число линий фиксируем по плановому
        объёму.
      </p>
      <h3>Какие значения меняются</h3>
      <p>
        Каждая дополнительная линия увеличивает стоимость оборудования, монтажа,
        площадки, аренды и штат. Ремонт распределяется по месяцам. Обучение
        оплачивается один раз.
      </p>
      <p>
        Смена продукта подставляет типовые параметры технологии и выпуска. Смена
        региона обновляет оклад, цены сырья и электричества по ближайшему городу
        из 20. При переносе площадки или смене рынка заново оцениваем путь по
        прямой × 1,25, минимум 20 км. Это приближение, без маршрутизации и
        проверки границ.
      </p>
      <p>
        Суммы округлены для отображения. Налог на прибыль, амортизация, кредиты,
        простой и оборотные средства не включены. Проверьте вводные по
        предложениям поставщиков до принятия инвестиционного решения.
      </p>
      <p>
        Карты —{" "}
        <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>
        ,{" "}
        <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">
          OpenMapTiles
        </a>{" "}
        и{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © участники OpenStreetMap
        </a>
        .
      </p>
    </div>
  );
}
function Comparison({
  s,
  saved,
  choose,
}: {
  s: Scenario;
  saved: Saved[];
  choose: (s: Scenario) => void;
}) {
  const [mine, mode] = useState(false);
  const current = calculate(s);
  const rows = mine
    ? [{ s, name: "Текущий расчёт", id: "current" }, ...saved]
    : regions.map((r) => ({
        name: r.city,
        id: r.id,
        s: r === current.region ? s : relocate(s, r),
      }));
  const sorted = rows
    .map((v) => ({ ...v, r: calculate(v.s) }))
    .sort((a, b) => b.r.margin - a.r.margin);
  return (
    <section className="card compare">
      <div className="between">
        <h2>{mine ? "Мои сценарии" : current.p.name}</h2>
        <div className="toggle">
          <button aria-pressed={!mine} onClick={() => mode(false)}>
            Города
          </button>
          <button aria-pressed={mine} onClick={() => mode(true)}>
            Сохранённые
          </button>
        </div>
      </div>
      <p>
        {mine
          ? "Текущий и сохранённые расчёты по убыванию рентабельности. Выберите строку, чтобы открыть вариант в калькуляторе."
          : num(s.volume) +
            " " +
            current.p.unit +
            "/мес. · Сбыт — " +
            current.market.city +
            ". Сортировка по рентабельности. В других городах применены примерные местные ставки и расчётное расстояние."}
      </p>
      <div className="table">
        <table>
          <thead>
            <tr>
              {[
                mine ? "Расчёт" : "Площадка",
                "Запуск",
                "Затраты / мес.",
                "Прибыль / мес.",
                "Рентабельность",
                "Окупаемость",
                "",
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr
                key={v.id}
                className={v.s === s ? "chosen" : ""}
                onClick={() => choose(v.s)}
              >
                <td>
                  <button>{v.name}</button>
                  {mine && (
                    <small>
                      {v.r.p.name} · {v.r.region.city}
                    </small>
                  )}
                </td>
                <td>{short(v.r.start)}</td>
                <td>{short(v.r.expenses)}</td>
                <td>{short(v.r.profit)}</td>
                <td className={v.r.margin > 0 ? "gain" : "loss"}>
                  {pct(v.r.margin)}
                </td>
                <td>{period(v.r.payback)}</td>
                <td>
                  <ChevronRight size={17} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function App() {
  const [s, set] = useState(() => initial(routeProduct));
  const [panel, show] = useState<Panel | null>(null);
  const [draft, change] = useState(s);
  const [page, go] = useState(0);
  const [saved, remember] = useState(getSaved);
  const [name, rename] = useState(""),
    [remove, del] = useState(""),
    [error, fail] = useState("");
  const [notice, notify] = useState("");
  const r = calculate(s);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => notify(""), 2700);
      return () => clearTimeout(t);
    }
  }, [notice]);
  function open(which: Panel) {
    change(s);
    fail("");
    rename(r.p.name + " · " + r.region.city);
    show(which);
  }
  function close() {
    show(null);
  }
  function choose(next: Scenario) {
    set(next);
    go(0);
    window.scrollTo(0, 0);
  }
  function persist(next: Saved[], text: string) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      remember(next);
      close();
      notify(text);
    } catch {
      fail("Не удалось записать данные. Проверьте доступ к памяти браузера.");
    }
  }
  function store() {
    if (!name.trim()) return;
    const date = new Date().toLocaleDateString("ru-RU");
    persist(
      [{ s, name: name.trim(), date, id: String(Date.now()) }, ...saved],
      "Расчёт сохранён в «Мои расчёты»",
    );
  }
  const selected = calculate(draft);
  return (
    <>
      <div className="app">
        <header>
          <div className="wrap">
            <button className="logo" onClick={() => go(0)}>
              <img src="/logo.svg" alt="" />
              Логист
            </button>
            <nav>
              {tabs.map(([text, Icon], i) => (
                <button
                  key={text}
                  aria-pressed={i === page}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {text}
                </button>
              ))}
            </nav>
            <button className="method" onClick={() => open("help")}>
              <CircleHelp />
              Методика
            </button>
          </div>
        </header>
        <main className="wrap">
          <div className="title between">
            <div className="headline">
              <h1>
                {page === 0
                  ? "Расчёт рентабельности"
                  : page === 1
                    ? "Сравнение площадок"
                    : "Мои расчёты"}
              </h1>
              {page === 0 && (
                <button className="example" onClick={() => open("help")}>
                  <Info />
                  Примерные ставки
                </button>
              )}
            </div>
            <div className="actions">
              {page === 0 ? (
                <>
                  <button className="btn" onClick={() => open("save")}>
                    <Bookmark />
                    Сохранить
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => open("report")}
                  >
                    <Download />
                    Скачать отчёт
                  </button>
                </>
              ) : (
                <button className="btn primary" onClick={() => go(0)}>
                  <Calculator />К калькулятору
                </button>
              )}
            </div>
          </div>
          {page === 0 ? (
            <div className="layout">
              <div>
                <Inputs s={s} set={set} open={open} />
              </div>
              <Results
                s={s}
                set={set}
                explain={() => open("help")}
                edit={() => open("edit")}
              />
            </div>
          ) : page === 1 ? (
            <Comparison s={s} saved={saved} choose={choose} />
          ) : (
            <section className="card details library">
              <p>
                Расчёты сохраняются в этом браузере на устройстве. Сравнить их
                можно во вкладке «Сравнение».
              </p>
              {saved.length === 0 ? (
                <div className="empty">
                  <FolderOpen size={42} />
                  <h2>Пока нет сохранённых расчётов</h2>
                  <button className="btn" onClick={() => open("save")}>
                    <Bookmark />
                    Сохранить текущий расчёт
                  </button>
                </div>
              ) : (
                saved.map((v) => {
                  const t = calculate(v.s);
                  return (
                    <div key={v.id} className="entry">
                      <button onClick={() => choose(v.s)}>
                        <span>
                          {v.name}
                          <small>
                            {v.date} · {t.p.name} · {t.region.city}
                          </small>
                        </span>
                        <strong>{pct(t.margin)}</strong>
                        <ChevronRight size={18} />
                      </button>
                      <button
                        className="icon"
                        aria-label={"Удалить " + v.name}
                        onClick={() => {
                          del(v.id);
                          open("delete");
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          )}
        </main>
        {panel === "help" && (
          <Dialog title="Методика расчёта" close={close}>
            <Help />
          </Dialog>
        )}
        {panel === "save" && (
          <Dialog
            title="Сохранить расчёт"
            close={close}
            footer={
              <button
                className="btn primary"
                disabled={!name.trim()}
                onClick={store}
              >
                Сохранить
              </button>
            }
          >
            <label className="field">
              Название
              <span className="input">
                <input
                  autoFocus
                  maxLength={70}
                  value={name}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") store();
                  }}
                  onChange={(e) => rename(e.target.value)}
                />
              </span>
            </label>
            <p>
              Сценарий будет доступен в разделе «Мои расчёты» на этом
              устройстве.
            </p>
            <span className="loss">{error}</span>
          </Dialog>
        )}
        {(panel === "delete" || panel === "reset") && (
          <Dialog
            title={
              panel === "delete" ? "Удалить расчёт?" : "Сбросить параметры?"
            }
            close={close}
            footer={
              <>
                <button className="btn" onClick={close}>
                  Отмена
                </button>
                <button
                  className="btn primary"
                  onClick={() => {
                    if (panel === "reset") {
                      set(initial(routeProduct));
                      close();
                    } else
                      persist(
                        saved.filter((v) => v.id !== remove),
                        "Расчёт удалён",
                      );
                  }}
                >
                  {panel === "delete" ? "Удалить" : "Сбросить"}
                </button>
              </>
            }
          >
            <p>
              {panel === "delete"
                ? "Сценарий «" +
                  saved.find((v) => v.id === remove)?.name +
                  "» будет удалён из этого браузера."
                : "Текущие параметры заменятся стартовым примером. Сохранённые расчёты останутся на месте."}
            </p>
            <span className="loss">{error}</span>
          </Dialog>
        )}
        {(panel === "edit" || panel === "map") && (
          <Dialog
            wide
            title={panel === "map" ? "Площадка в России" : "Настройка затрат"}
            close={close}
            footer={
              <>
                <span className="preview">
                  Прибыль в месяц <b>{short(selected.profit)}</b>
                </span>
                <button
                  className="btn primary"
                  onClick={() => {
                    set(draft);
                    close();
                  }}
                >
                  Применить
                </button>
              </>
            }
          >
            {panel === "edit" ? (
              <CostsEditor s={draft} set={change} />
            ) : (
              <>
                <CitySelect s={draft} set={change} />
                <MapView
                  point={draft.point}
                  onPick={(p) => change(relocate(draft, p))}
                />
                <p>
                  {draft.point.lat.toFixed(5)}, {draft.point.lng.toFixed(5)} ·
                  Ставки по ближайшему городу — {selected.region.city} (
                  {num(Math.round(distance(draft.point, selected.region)))} км).
                  Нажмите на карту или перетащите метку. Проверьте, что точка
                  находится в России.
                </p>
              </>
            )}
          </Dialog>
        )}
        {panel === "report" && (
          <Dialog
            title="Отчёт о производстве"
            close={close}
            footer={
              <button className="btn primary" onClick={() => window.print()}>
                <Download />
                Печать / Сохранить PDF
              </button>
            }
          >
            <h3>
              {r.p.name} · {r.region.city}
            </h3>
            <Rows
              items={[
                ["Стоимость запуска", rub(r.start)],
                ["Прибыль в месяц", rub(r.profit)],
                ["Окупаемость", period(r.payback)],
              ]}
            />
            <p>
              В отчёте — параметры производства, смета, штат и риски. В окне
              печати выберите «Сохранить как PDF».
            </p>
          </Dialog>
        )}
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
      </div>
      <Report s={s} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
