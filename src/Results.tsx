import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  CircleHelp,
  ChartPie,
  Truck,
  UsersRound,
  TriangleAlert,
  ExternalLink,
  Info,
  CheckCircle2,
  Settings2,
} from "lucide-react";
import {
  calculate,
  risks,
  monthlyNames,
  openingNames,
  type Result,
  type Scenario,
} from "./model";
import { num, pct, period, rub, short } from "./format";
import { Factory } from "./Factory";
import { RouteFields, type Editor } from "./Inputs";

function range(n: number) {
  return short(n * 0.85) + " – " + short(n * 1.15);
}
const colors = [
  "#00876b",
  "#55c7a2",
  "#79a6f6",
  "#ffbf62",
  "#a28ce5",
  "#c6d1d6",
];
const tabs = [
  ["Финансы", ChartPie],
  ["Логистика", Truck],
  ["Персонал", UsersRound],
  ["Риски", TriangleAlert],
] as const;
function Breakdown({ r }: { r: Result }) {
  const [launch, mode] = useState(false);
  const total = launch ? r.start : r.expenses,
    costs = launch ? r.opening : r.monthly,
    names = launch ? openingNames : monthlyNames;
  let offset = 0;
  return (
    <section className="card structure">
      <div className="between">
        <h2>Структура затрат</h2>
        <div className="toggle">
          <button aria-pressed={!launch} onClick={() => mode(false)}>
            В месяц
          </button>
          <button aria-pressed={launch} onClick={() => mode(true)}>
            На запуск
          </button>
        </div>
      </div>
      <div className="breakdown">
        <div className="donut">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            {total === 0 && (
              <circle
                cx="100"
                cy="100"
                r="85"
                fill="none"
                stroke="#e5eee9"
                strokeWidth="26"
              />
            )}
            {costs.map((v, i) => {
              const start = offset,
                span = total ? (v / total) * 100 : 0;
              offset += span;
              const size =
                span === 100 ? 100 : Math.max(span - 0.42, span * 0.7);
              return (
                <circle
                  key={i}
                  cx="100"
                  cy="100"
                  r="85"
                  fill="none"
                  pathLength="100"
                  stroke={colors[i]}
                  strokeWidth="26"
                  strokeDasharray={size + " " + (100 - size)}
                  strokeDashoffset={-start}
                  transform="rotate(-90 100 100)"
                />
              );
            })}
          </svg>
          <div>
            <span>{launch ? "На запуск" : "В месяц"}</span>
            <strong>{short(total)}</strong>
          </div>
        </div>
        <div className="legend">
          {names.map((name, i) => (
            <div key={name}>
              <span className="dot" style={{ background: colors[i] }} />
              {name}
              <strong>{rub(costs[i])}</strong>
              <span>{pct(total ? (costs[i] / total) * 100 : 0)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Rows({ items }: { items: [string, string][] }) {
  return (
    <div className="rows">
      {items.map(([a, b]) => (
        <div key={a}>
          <span>{a}</span>
          <strong>{b}</strong>
        </div>
      ))}
    </div>
  );
}
function MoreCosts({ r, s }: { r: Result; s: Scenario }) {
  return (
    <section className="card details">
      <h2>Запуск производства</h2>
      <Rows
        items={[
          [`Стоимость запуска · линий: ${r.lines}`, rub(r.start)],
          [
            r.balance < 0 ? "Дефицит бюджета" : "Остаток бюджета",
            rub(Math.abs(r.balance)),
          ],
          ["Себестоимость единицы", rub(r.unit)],
          [
            "Точка безубыточности",
            r.breakeven === null || r.breakeven > s.capacity * r.lines
              ? "Вне мощности"
              : num(r.breakeven) + " " + r.p.unit + "/мес.",
          ],
        ]}
      />
      <div className={"note " + (r.balance < 0 ? "bad" : "")}>
        {r.balance < 0 ? <TriangleAlert /> : <CheckCircle2 />}
        {r.balance < 0
          ? "Бюджет ниже стоимости запуска. Найдите дополнительное финансирование или снизьте затраты."
          : "Бюджет покрывает запуск. Отдельно предусмотрите деньги на первые месяцы работы."}
      </div>
    </section>
  );
}
export function Results({
  s,
  set,
  explain,
  edit,
}: Editor & { explain: () => void; edit: () => void }) {
  const [tab, go] = useState(0);
  const r = calculate(s),
    positive = r.profit > 0;
  const Trend = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="results">
      <section className="hero">
        <Factory />
        <div className="herotop">
          <span>Рентабельность продаж</span>
          <button aria-label="Как считается рентабельность" onClick={explain}>
            <CircleHelp size={16} />
          </button>
        </div>
        <div className="value">
          <strong>{pct(r.margin)}</strong>
          <span className={"badge " + (positive ? "" : "negative")}>
            <Trend size={17} strokeWidth={2.3} />
            {positive ? "Прибыльно" : r.profit < 0 ? "Убыточно" : "В ноль"}
          </span>
        </div>
        <div className="metrics">
          {[
            ["Выручка в месяц", short(r.revenue)],
            ["Прибыль в месяц", short(r.profit)],
            ["Окупаемость", period(r.payback)],
          ].map(([label, v]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </section>
      <div className="tabs">
        {tabs.map(([label, Icon], i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => go(i)}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <Breakdown r={r} />
          <MoreCosts s={s} r={r} />
        </>
      )}
      {tab === 1 && (
        <section className="card details">
          <h2>
            {r.region.city} → {r.market.city}
          </h2>
          <p>
            {num(r.tons)} т в месяц · {num(r.km)} км ·{" "}
            <b>{rub(r.monthly[2])}/мес.</b>
          </p>
          <RouteFields s={s} set={set} />
          <p>
            Оценка для автоперевозки до города сбыта.{" "}
            {s.km === null
              ? "Расстояние по прямой × 1,25, минимум 20 км."
              : "Используется ваш километраж."}{" "}
            Тарифы и ограничения по габаритам уточните у перевозчика.
          </p>
          <h3>Где уточнить стоимость</h3>
          <div className="links">
            {[
              ["АТИ.СУ", "https://ati.su/"],
              ["Деловые Линии", "https://www.dellin.ru/"],
              ["ПЭК", "https://pecom.ru/"],
            ].map(([a, url]) => (
              <a key={a} href={url} target="_blank" rel="noreferrer">
                {a}
                <ExternalLink />
              </a>
            ))}
          </div>
        </section>
      )}
      {tab === 2 && (
        <section className="card details">
          <div className="between">
            <h2>Персонал · {r.people} чел.</h2>
            <button className="link" onClick={edit}>
              <Settings2 />
              Настроить
            </button>
          </div>
          <p>
            План найма на весь объём. Ссылки открывают поиск вакансий на hh.ru с
            названием города, чтобы сверить условия и зарплаты.
          </p>
          {r.roles.map((v) => (
            <div className="job" key={v.name}>
              <a
                target="_blank"
                rel="noreferrer"
                href={
                  "https://hh.ru/search/vacancy?text=" +
                  encodeURIComponent(v.name + " " + r.region.city)
                }
              >
                {v.name}
                <ExternalLink />
              </a>{" "}
              <strong>{v.count} чел.</strong>
            </div>
          ))}
          <Rows
            items={[
              [
                `ФОТ с начислениями ${num(s.burden)}%`,
                rub(r.monthly[1]) + "/мес.",
              ],
              ["Разовое обучение", rub(r.opening[3])],
            ]}
          />
        </section>
      )}
      {tab === 3 && (
        <section className="card details">
          <h2>Чувствительность к изменениям</h2>
          <p>
            При сохранении объёма выпуска операционная прибыль за месяц составит
          </p>
          <Rows
            items={[
              ["Цена продажи −10%", rub(r.profit - r.revenue * 0.1)],
              ["Затраты +15%", rub(r.profit - r.expenses * 0.15)],
              ["Оба изменения сразу", rub(r.stress)],
            ]}
          />
          <h3>Диапазон затрат</h3>
          <p>Если смета отклонится на 15% в любую сторону, затраты составят</p>
          <Rows
            items={[
              ["Запуск", range(r.start)],
              ["За месяц", range(r.expenses)],
            ]}
          />
          <p>
            Это сценарий для проверки запаса средств. Фактическое отклонение
            может быть больше.
          </p>
          <h3>Что проверить перед запуском</h3>
          {risks(s, r).map((t) => (
            <p key={t} className="risk">
              <TriangleAlert />
              {t}
            </p>
          ))}
        </section>
      )}
      <div className="hint">
        <Info size={16} />
        Предварительный расчёт по примерным ставкам. Прибыль указана до налога
        на прибыль, амортизации и процентов по кредитам.
      </div>
    </div>
  );
}
export function Report({ s }: { s: Scenario }) {
  const r = calculate(s);
  return (
    <article className="report">
      <h1>Логист / {r.p.name}</h1>
      <p>
        {new Date().toLocaleDateString("ru-RU")} · {r.region.city} (
        {s.point.lat.toFixed(4)}, {s.point.lng.toFixed(4)}) → {r.market.city}
      </p>
      <p>
        Предварительная оценка по введённым и примерным ставкам. Весь выпуск
        продаётся за месяц. Без НДС, налога на прибыль, амортизации, кредитов и
        оборотных средств.
      </p>
      <Rows
        items={[
          [
            "Объём в месяц × цена",
            num(s.volume) + " " + r.p.unit + " × " + rub(s.price),
          ],
          ["Выручка за месяц", rub(r.revenue)],
          ["Операционная прибыль за месяц", rub(r.profit)],
          ["Рентабельность продаж", pct(r.margin)],
          ["Окупаемость", period(r.payback)],
          ["Бюджет / остаток", rub(s.budget) + " / " + rub(r.balance)],
          ["Себестоимость", rub(r.unit)],
          [
            "Безубыточный объём при текущих линиях",
            r.breakeven === null || r.breakeven > s.capacity * r.lines
              ? "Вне мощности"
              : num(r.breakeven) + " " + r.p.unit + "/мес.",
          ],
        ]}
      />
      <h3>Запуск · {rub(r.start)}</h3>
      <Rows items={openingNames.map((name, i) => [name, rub(r.opening[i])])} />
      <h3>Ежемесячные расходы · {rub(r.expenses)}</h3>
      <Rows items={monthlyNames.map((name, i) => [name, rub(r.monthly[i])])} />
      <div className="page">
        <h2>Допущения и риски</h2>
        <p>
          Линий — {r.lines}, мощность каждой — {num(s.capacity)} {r.p.unit}/мес.
          Сырьё — {num(s.raw)} ₽ и энергия — {num(s.kwh)} кВт·ч на единицу по{" "}
          {num(s.power)} ₽/кВт·ч. Ремонт — {s.repair}% в год от стоимости
          оборудования. Аренда — {rub(s.rent)} за линию в месяц, прочее —{" "}
          {rub(s.other)}.
        </p>
        <p>
          Перевозка в месяц — {num(r.tons)} т × {num(r.km)} км (
          {s.km === null
            ? "оценка по прямой × 1,25, минимум 20 км"
            : "введено вручную"}
          ) × {num(s.freight)} ₽/т·км.
        </p>
        <h3>Штат · {r.people} чел.</h3>
        <Rows items={r.roles.map((v) => [v.name, v.count + " чел."])} />
        <p>
          Средний оклад — {rub(s.wage)}, начисления — {num(s.burden)}%, обучение
          — {rub(s.training)} на человека.
        </p>
        <h3>Риски</h3>
        <p>
          При отклонении сметы на ±15% запуск обойдётся в {range(r.start)},
          месяц работы — в {range(r.expenses)}.
        </p>
        <p>При цене −10% и расходах +15% прибыль — {rub(r.stress)}/мес.</p>
        {risks(s, r).map((t) => (
          <p key={t}>• {t}</p>
        ))}
      </div>
    </article>
  );
}
