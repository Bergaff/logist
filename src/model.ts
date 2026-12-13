import { regions } from "./regions.ts";

export const products = [
  {
    name: "Деревянные шпалы",
    unit: "шт.",
    volume: 5000,
    price: 2400,
    capacity: 6000,
    raw: 1050,
    kwh: 8,
    weight: 75,
    equipment: 24e6,
    site: 8e6,
    setup: 2e6,
    rent: 310000,
    other: 190000,
    crew: [7, 3, 2, 2, 1],
    operator: "Оператор пропиточной установки",
    risk: "Согласуйте требования к пропитке, обращению с отходами и приёмке шпал с заказчиком.",
  },
  {
    name: "Деревянные поддоны",
    unit: "шт.",
    volume: 12000,
    price: 900,
    capacity: 15000,
    raw: 415,
    kwh: 2,
    weight: 22,
    equipment: 12e6,
    site: 4e6,
    setup: 1.2e6,
    rent: 220000,
    other: 150000,
    crew: [5, 4, 1, 1, 1],
    operator: "Сборщик поддонов",
    risk: "Для экспорта уточните порядок фитосанитарной обработки и маркировки тары.",
  },
  {
    name: "Пиломатериалы",
    unit: "м³",
    volume: 900,
    price: 18500,
    capacity: 1000,
    raw: 9100,
    kwh: 120,
    weight: 610,
    equipment: 31e6,
    site: 10e6,
    setup: 3e6,
    rent: 360000,
    other: 225000,
    crew: [6, 3, 2, 2, 1],
    operator: "Оператор сушильной камеры",
    risk: "Проверьте выход годной древесины, сезонность поставок и время сушки.",
  },
];
export type Point = { lat: number; lng: number };
export function distance(a: Point, b: Point) {
  const r = Math.PI / 180;
  const h =
    Math.sin(((a.lat - b.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) *
      Math.cos(b.lat * r) *
      Math.sin(((a.lng - b.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export const nearest = (point: Point) =>
  regions.reduce((a, b) => (distance(a, point) <= distance(b, point) ? a : b));
export const city = (id: string) =>
  regions.find((r) => r.id === id) ?? regions[0];
export function initial(product = 0, region = "perm") {
  const p = products[product],
    r = city(region);
  return {
    product,
    point: { lat: r.lat, lng: r.lng },
    volume: p.volume,
    price: p.price,
    budget: 50e6,
    market: "msk",
    km: null as number | null,
    freight: 3.4,
    weight: p.weight,
    raw: Math.round(p.raw * r.wood),
    wage: r.wage,
    power: r.power,
    kwh: p.kwh,
    burden: 30,
    repair: 5,
    training: 25000,
    rent: p.rent,
    other: p.other,
    equipment: p.equipment,
    site: p.site,
    setup: p.setup,
    capacity: p.capacity,
    crew: [...p.crew],
  };
}
export type Scenario = ReturnType<typeof initial>;
export function relocate(s: Scenario, point: Point) {
  const r = nearest(point);
  const next = { ...s, point: { lat: point.lat, lng: point.lng }, km: null };
  if (r === nearest(s.point)) return next;
  const { raw, power, wage } = initial(s.product, r.id);
  return { ...next, raw, power, wage };
}
export const monthlyNames = [
  "Сырьё и материалы",
  "Фонд оплаты труда",
  "Логистика",
  "Электроэнергия",
  "Ремонт и ТО",
  "Аренда и прочее",
];
export const openingNames = [
  "Оборудование",
  "Подготовка площадки",
  "Монтаж и пусконаладка",
  "Обучение персонала",
];
export function calculate(s: Scenario) {
  const p = products[s.product],
    region = nearest(s.point),
    market = city(s.market);
  const km = s.km ?? Math.max(20, Math.round(distance(s.point, market) * 1.25));
  const lines = Math.ceil(s.volume / s.capacity);
  const roles = [
    "Оператор лесопильной линии",
    p.operator,
    "Водитель погрузчика",
    "Слесарь-ремонтник",
    "Мастер смены",
  ].map((name, i) => ({ name, count: s.crew[i] * lines }));
  const people = roles.reduce((sum, r) => sum + r.count, 0);
  const tons = (s.weight * s.volume) / 1000;
  const delivery = tons * km * s.freight;
  const utilities = s.power * s.kwh * s.volume;
  const fixed =
    people * s.wage * (1 + s.burden / 100) +
    (s.equipment * lines * s.repair) / 1200 +
    s.rent * lines +
    s.other;
  const variable = s.raw * s.volume + utilities + delivery;
  const monthly = [
    s.raw * s.volume,
    people * s.wage * (1 + s.burden / 100),
    delivery,
    utilities,
    (s.equipment * lines * s.repair) / 1200,
    s.rent * lines + s.other,
  ];
  const opening = [
    s.equipment * lines,
    s.site * lines,
    s.setup * lines,
    people * s.training,
  ];
  const start = opening.reduce((a, b) => a + b, 0),
    expenses = fixed + variable;
  const revenue = s.price * s.volume,
    profit = revenue - expenses;
  const margin = (profit / revenue) * 100;
  const breakeven =
    revenue > variable
      ? Math.ceil((fixed * s.volume) / (revenue - variable))
      : null;
  return {
    region,
    market,
    p,
    km,
    lines,
    roles,
    people,
    tons,
    monthly,
    opening,
    start,
    expenses,
    revenue,
    profit,
    margin,
    breakeven,
    payback: profit > 0 ? start / profit : null,
    balance: s.budget - start,
    unit: expenses / s.volume,
    stress: revenue * 0.9 - expenses * 1.15,
  };
}
export type Result = ReturnType<typeof calculate>;
export function risks(s: Scenario, r: Result) {
  return [
    distance(s.point, r.region) > 100
      ? "Площадка далеко от ближайшего города в базе. Замените ставки региона местными значениями."
      : "",
    r.balance < 0
      ? "Бюджет не покрывает запуск. Пересмотрите стоимость линии или объём выпуска."
      : r.balance < r.expenses
        ? "После запуска останется меньше одного месяца расходов. Проверьте запас оборотных средств."
        : "",
    r.profit <= 0
      ? "Проект не приносит операционной прибыли при текущих параметрах."
      : r.stress < 0
        ? "При снижении цены на 10% и росте затрат на 15% проект станет убыточным."
        : "",
    r.lines > 1
      ? "Для этого объёма требуется несколько линий. Проверьте возможность работы в дополнительные смены."
      : "",
    r.p.risk,
    "Уточните ставки перевозчиков, обратный пробег и доставку сырья. Проверьте спрос и условия сбыта на весь объём.",
    "Учтите налоги на прибыль, кредит, амортизацию, сертификацию и оборотный капитал отдельно.",
  ].filter(Boolean);
}
