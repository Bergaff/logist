import { useState } from "react";
import {
  ChevronDown,
  Factory,
  MapPin,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import {
  initial,
  products,
  relocate,
  calculate,
  city,
  type Scenario,
} from "./model";
import { num, rub } from "./format";
import { regions } from "./regions";
import { MapView } from "./Map";

export type Editor = { s: Scenario; set: (s: Scenario) => void };
export function Field({
  label,
  value,
  onChange,
  unit,
  min = 0,
  max = 999999999,
  decimal = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit: string;
  min?: number;
  max?: number;
  decimal?: boolean;
}) {
  const [draft, edit] = useState<string | null>(null);
  const [error, warn] = useState(false);

  function update(raw: string) {
    const t = raw.replace(/\s/g, "").replace(".", ",");
    if (!(decimal ? /^\d*(,\d{0,2})?$/ : /^\d*$/).test(t)) return;
    const n = Number(t.replace(",", "."));
    const invalid = !t || !Number.isFinite(n) || n < min || n > max;
    warn(invalid);
    edit(t);
    if (!invalid) onChange(n);
  }
  return (
    <label className="field">
      {label}
      <span className={"input " + (error ? "error" : "")}>
        <input
          aria-label={label}
          inputMode={decimal ? "decimal" : "numeric"}
          value={draft ?? num(value)}
          onChange={(e) => update(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => {
            edit(null);
            warn(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span>{unit}</span>
      </span>
      {error && (
        <small>
          Введите от {num(min)} до {num(max)}. Сохранено {num(value)}.
        </small>
      )}
    </label>
  );
}
export function SelectField({
  label,
  value,
  onChange,
  items,
  location = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { value: string; text: string }[];
  location?: boolean;
}) {
  const Icon = location ? MapPin : Factory;
  return (
    <label className="field">
      {label}
      <span className="input select">
        <Icon size={18} />
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {items.map((i) => (
            <option key={i.value} value={i.value}>
              {i.text}
            </option>
          ))}
        </select>
        <ChevronDown size={17} />
      </span>
    </label>
  );
}
const places = regions.map((r) => ({
  value: r.id,
  text: r.city === r.region ? r.city : r.city + ", " + r.region,
}));
export function CitySelect({ s, set }: Editor) {
  return (
    <SelectField
      label="Место производства"
      location
      value={calculate(s).region.id}
      items={places}
      onChange={(id) => set(relocate(s, city(id)))}
    />
  );
}
export function Inputs({
  s,
  set,
  open,
}: { open: (modal: "map" | "edit" | "reset") => void } & Editor) {
  const { p, region, balance } = calculate(s);
  return (
    <aside className="card params">
      <div className="between">
        <h2>
          <SlidersHorizontal />
          Параметры
        </h2>
        <button
          className="icon"
          aria-label="Сбросить параметры"
          onClick={() => open("reset")}
          title="Сбросить параметры"
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <SelectField
        label="Тип производства"
        value={String(s.product)}
        items={products.map((p, i) => ({ text: p.name, value: String(i) }))}
        onChange={(v) =>
          set({
            ...initial(+v, region.id),
            point: s.point,
            budget: s.budget,
            market: s.market,
            km: s.km,
            freight: s.freight,
            wage: s.wage,
            power: s.power,
          })
        }
      />
      <div>
        <CitySelect s={s} set={set} />
        <MapView
          point={s.point}
          onPick={(point) => set(relocate(s, point))}
          expand={() => open("map")}
        />
      </div>
      <Field
        label="Объём производства"
        min={1}
        max={1000000}
        value={s.volume}
        onChange={(volume) => set({ ...s, volume })}
        unit={p.unit + "/мес."}
      />
      <Field
        label="Цена продажи"
        value={s.price}
        min={1}
        max={10000000}
        onChange={(price) => set({ ...s, price })}
        unit={"₽/" + p.unit}
        decimal
      />
      <Field
        label="Бюджет на запуск"
        value={s.budget}
        max={999999999999}
        onChange={(budget) => set({ ...s, budget })}
        unit="₽"
      />
      {balance < 0 && (
        <div className="deficit" role="status">
          Для запуска не хватает {rub(-balance)}
        </div>
      )}
      <button className="btn tune" onClick={() => open("edit")}>
        <Settings2 />
        Настроить затраты
      </button>
    </aside>
  );
}
export function RouteFields({ s, set }: Editor) {
  const r = calculate(s);
  return (
    <div className="fields">
      <SelectField
        label="Город сбыта"
        location
        items={places}
        value={s.market}
        onChange={(market) => set({ ...s, market, km: null })}
      />
      <Field
        label="Расстояние"
        value={s.km ?? r.km}
        max={50000}
        unit="км"
        onChange={(km) => set({ ...s, km })}
      />
      <Field
        label="Тариф за тонно-километр"
        value={s.freight}
        unit="₽"
        decimal
        max={10000}
        onChange={(freight) => set({ ...s, freight })}
      />
      <Field
        label="Масса единицы"
        value={s.weight}
        unit="кг"
        decimal
        max={5000}
        onChange={(weight) => set({ ...s, weight })}
      />
      {s.km !== null && (
        <button className="link" onClick={() => set({ ...s, km: null })}>
          Вернуть авторасчёт пути
        </button>
      )}
    </div>
  );
}
export function CostsEditor({ s, set }: Editor) {
  const r = calculate(s);
  function field(
    key: {
      [K in keyof Scenario]: Scenario[K] extends number ? K : never;
    }[keyof Scenario],
    label: string,
    unit = "₽",
    max = 999999999,
    min = 0,
  ) {
    return (
      <Field
        label={label}
        value={s[key]}
        onChange={(v) => set({ ...s, [key]: v })}
        unit={unit}
        max={max}
        min={min}
        decimal={key !== "capacity"}
      />
    );
  }
  return (
    <div className="edit">
      <p>
        Здесь приведены примерные ставки. Замените их своими данными. При смене
        региона обновятся сырьё, оклад и тариф на электроэнергию.
      </p>
      <h3>Производство</h3>
      <div className="fields">
        {field(
          "capacity",
          "Мощность одной линии",
          r.p.unit + "/мес.",
          1000000,
          1,
        )}
        {field("raw", "Сырьё с доставкой", "₽/" + r.p.unit)}
        {field("power", "Тариф на электричество", "₽/кВт·ч", 1000)}
        {field("kwh", "Энергия на единицу", "кВт·ч", 100000)}
        {field("rent", "Аренда на линию", "₽/мес.")}
        {field("repair", "Ремонт от цены техники", "% в год", 100)}
        {field("other", "Прочие расходы", "₽/мес.")}
      </div>
      <h3>Запуск одной линии</h3>
      <div className="fields">
        {field("equipment", "Оборудование")}
        {field("site", "Подготовка площадки")}
        {field("setup", "Монтаж и пусконаладка")}
        {field("training", "Обучение сотрудника", "₽/чел.")}
      </div>
      <h3>Сотрудники на одну линию</h3>
      <div className="fields">
        {field("wage", "Средний оклад", "₽/мес.", 10000000)}
        {field("burden", "Начисления на зарплату", "%", 100)}
        {r.roles.map((role, i) => (
          <Field
            key={role.name}
            value={s.crew[i]}
            label={role.name}
            unit="чел."
            max={5000}
            onChange={(n) =>
              set({ ...s, crew: s.crew.map((a, j) => (i === j ? n : a)) })
            }
          />
        ))}
      </div>
      <h3>Доставка покупателю</h3>
      <RouteFields s={s} set={set} />
    </div>
  );
}
