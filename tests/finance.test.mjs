import test from "node:test";
import assert from "node:assert/strict";
import {
  calculate,
  initial,
  relocate,
  city,
  products,
  distance,
  risks,
} from "../src/model.ts";
import { regions } from "../src/regions.ts";
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const approx = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} vs ${b}`);

test("Расчёт на контрольных данных с заданным расстоянием", () => {
  const s = { ...initial(), km: 1000, freight: 4 };
  const r = calculate(s);
  assert.equal(r.people, 15);
  assert.equal(r.tons, 375);
  assert.deepEqual(
    r.monthly,
    [5250000, 1384500, 1500000, 288000, 100000, 500000],
  );
  assert.deepEqual(r.opening, [24000000, 8000000, 2000000, 375000]);
  assert.equal(r.profit, 2977500);
  approx(r.margin, 24.8125);
  approx(r.payback, 34375000 / 2977500);
  assert.equal(r.breakeven, Math.ceil(1984500 / (2400 - 1050 - 300 - 57.6)));
  approx(r.stress, 10800000 - 9022500 * 1.15);
});
test("Бюджет меняет остаток, не меняя рентабельность", () => {
  const r = calculate(initial()),
    s = { ...initial(), budget: 0 },
    low = calculate(s);
  assert.equal(low.margin, r.margin);
  assert.equal(low.payback, r.payback);
  assert.equal(low.balance, -r.start);
  assert.match(risks(s, low).join(" "), /Бюджет/);
});
test("Переменные расходы выше цены, нет окупаемости", () => {
  const r = calculate({ ...initial(), price: 200 });
  assert.ok(r.margin < 0);
  assert.equal(r.payback, null);
  assert.equal(r.breakeven, null);
});
test("Безубыточный месяц", () => {
  const r = calculate({
    ...initial(),
    km: 0,
    price: 1050,
    kwh: 0,
    wage: 0,
    rent: 0,
    other: 0,
    repair: 0,
  });
  assert.equal(r.profit, 0);
  assert.equal(r.payback, null);
  assert.equal(r.breakeven, null);
});
test("Новая линия добавляет персонал, обучение, аренду и оборудование", () => {
  const s = initial(),
    a = calculate({ ...s, volume: s.capacity }),
    b = calculate({ ...s, volume: s.capacity + 1 });
  assert.equal(a.lines, 1);
  assert.equal(b.lines, 2);
  assert.equal(b.people, a.people * 2);
  assert.equal(b.start, a.start * 2);
  assert.equal(b.monthly[5], a.monthly[5] + s.rent);
});
test("При переезде пересчитывается маршрут, внутри города сохраняются свои ставки", () => {
  const s = { ...initial(), wage: 12345, km: 123 };
  const t = relocate(s, { lat: 58.02, lng: 56.2 });
  assert.equal(t.wage, s.wage);
  assert.equal(t.km, null);
  const m = relocate(s, city("msk"));
  assert.equal(m.wage, city("msk").wage);
  assert.equal(calculate(m).km, 20);
  assert.equal(distance(m.point, city("msk")), 0);
});
test("Суммы сходятся по всем 60 стартовым сценариям", () => {
  for (const r of regions)
    for (let i = 0; i < products.length; i++) {
      const s = initial(i, r.id),
        x = calculate(s);
      assert.equal(x.region.id, r.id);
      assert.equal(x.start, sum(x.opening));
      approx(x.expenses, sum(x.monthly));
      approx(x.profit, x.revenue - sum(x.monthly));
      approx(x.unit * s.volume, x.expenses);
      assert.ok(x.payback === null || x.payback > 0);
    }
});
