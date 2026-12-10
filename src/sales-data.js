const amountFormatter = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });
const shortDateFormatter = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export function formatSalesAmount(amount) {
  return amountFormatter.format(amount);
}

export function daysInSalesMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

export const targetWorkingDays = 26;

export function getDailyTarget(monthlyTarget) {
  return monthlyTarget == null ? null : monthlyTarget / targetWorkingDays;
}

export function formatSalesDate(date, withYear = false) {
  const formatter = withYear ? fullDateFormatter : shortDateFormatter;
  return formatter.format(new Date(`${date}T00:00:00Z`));
}

export function todayInBangkok() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Bangkok",
  }).formatToParts();
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type).value).join("-");
}

function salesByDate(entries) {
  return [...entries.keys()].sort().map((date) => ({ date, amount: entries.get(date) }));
}

export function getPCSales(pc) {
  return salesByDate(new Map(Object.entries(pc.dailySales ?? {})));
}

export function sumSales(sales) {
  return sales.reduce((cents, { amount }) => cents + Math.round(amount * 100), 0) / 100;
}

export function getOverviewSales(districts) {
  const totals = new Map();
  for (const { pcs } of districts) {
    for (const pc of pcs) {
      for (const [date, amount] of Object.entries(pc.dailySales ?? {})) {
        totals.set(date, (totals.get(date) ?? 0) + Math.round(amount * 100));
      }
    }
  }
  return salesByDate(totals).map(({ date, amount }) => ({ date, amount: amount / 100 }));
}

export function getMonthlyForecast(sales, today = todayInBangkok()) {
  const monthKey = today.slice(0, 7);
  const recorded = sales.filter(({ date }) => date.startsWith(monthKey) && date <= today);
  const actual = sumSales(recorded);
  if (!recorded.length) return { actual, forecast: null };

  const remaining = daysInSalesMonth(monthKey) - Number(today.slice(-2));
  return { actual, forecast: actual + (actual / recorded.length) * remaining };
}
