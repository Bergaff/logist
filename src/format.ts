const fmt = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
export const num = (n: number) => fmt.format(n);
export const rub = (n: number) => num(Math.round(n)) + " ₽";
export const short = (n: number) =>
  Math.abs(n) >= 1e6 ? num(n / 1e6) + " млн ₽" : rub(n);
export const pct = (n: number) => num(Math.round(n * 10) / 10) + "%";
export const period = (n: number | null) =>
  n === null
    ? "Не окупается"
    : n === 0
      ? "Сразу"
      : n < 1
        ? "до 1 мес."
        : num(Math.ceil(n)) + " мес.";
