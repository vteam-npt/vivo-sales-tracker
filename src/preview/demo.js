import { bangkokToday, dayKey, personReportLabel, salesBalances } from "./report-data";
import { getMonthlyForecast, getPCSales } from "../sales-data";
import { withDayValues } from "../sales-entry";

export const demoKey = "vivo.report-preview.v1";
const demoPeople = [
  [["มายด์", "ร้านมือถือกลางเมือง", "V101"], ["โอม", "ร้านโมบายพลัส", "V102"], ["พลอย", "ร้านสมาร์ทโฟน", "V103"]],
  [["บีม", "ร้านโมบายพลัส", "V201"], ["นัท", "ร้านมือถือริมคลอง", "V202"]],
  [["ฟ้า", "ร้านโฟนสเตชั่น", "V301"], ["มอส", "ร้านมือถือหน้าเมือง", "V302"]],
];
export function loadDemo() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(demoKey));
  } catch {}
  const today = bangkokToday();
  const month = today.slice(0, 7);
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const dates = Array.from({ length: daysInMonth }, (_, n) => month + "-" + String(n + 1).padStart(2, "0"));
  const districts = Array.isArray(saved) ? saved : demoPeople.map((group, i) => ({
    id: "area-" + i, name: "เขต " + (i + 1),
    pcs: group.map(([name, store, code]) => ({ id: code, name, store, code, goal: 225000 })),
  }));
  return districts.map((district, i) => ({ ...district, pcs: district.pcs.map((pc, j) => {
    if (!demoPeople.flat().some(([, , code]) => code === pc.id)) return pc;
    const records = { ...pc.records };
    let total = 0;
    dates.forEach((date, n) => {
      const key = dayKey(pc.id, date), existing = records[key];
      if (existing) {
        total = existing.values.vivoMonthAmount ?? total + (existing.values.vivoAmount ?? 0);
        return;
      }
      const count = 1 + ((n * 7 + i + j) % 4);
      let increment = pc.id === "V101"
        ? [9000, 12000, 6000][n % 3]
        : count * (4990 + ((n + 2*i + j) % 5) * 850);
      // Fill gaps without overwriting a saved cumulative report.
      const next = dates.slice(n + 1).map(d => records[dayKey(pc.id, d)]).find(r => r?.values.vivoMonthAmount != null);
      if (next) {
        const days = Number(next.date.slice(-2)) - (n + 1);
        increment = Math.max(0, Math.floor(((next.values.vivoPriorAmount ?? next.values.vivoMonthAmount) - total) / days));
      }
      total += increment;
      records[key] = { id: pc.id, label: personReportLabel(pc), date, values: { vivoMonthAmount: total, vivoUnits: count } };
    });
    const seeded = fromRecords(pc, records);
    // Rebuilding the sample report history must not change already-entered actuals.
    seeded.dailySales = { ...seeded.dailySales, ...pc.dailySales };
    if (pc.demoSeededTargetMonths?.includes(month)) return seeded;
    const monthlyTargets = { ...pc.monthlyTargets };
    if (monthlyTargets[month] == null) {
      const sales = getPCSales(seeded);
      const { forecast } = getMonthlyForecast(sales, today);
      const baseline = sales.find(row => row.date.startsWith(month) && row.amount > 0)?.amount ?? 9000;
      const targetPerDay = pc.id === "V101" ? baseline
        : Math.max(100, Math.round((forecast ?? 300000) * ((i + j) % 2 ? 1.24 : .76) / 3000) * 100);
      monthlyTargets[month] = Math.round(targetPerDay * 3000) / 100;
    }
    return { ...seeded, monthlyTargets, demoSeededTargetMonths: [...(pc.demoSeededTargetMonths ?? []), month] };
  }) }));
}
export function withRecord(pc, record) {
  const records = { ...pc.records, [dayKey(pc.id, record.date)]: record };
  const dailyMetrics = { ...pc.dailyMetrics };
  delete dailyMetrics[record.date];
  const updated = fromRecords({ ...pc, dailyMetrics }, records);
  const previousMetrics = pc.dailyMetrics?.[record.date];
  return previousMetrics ? withDayValues(updated, record.date, {
    ...previousMetrics,
    vivoAmount: updated.dailySales[record.date],
    vivoUnits: record.values.vivoUnits,
  }) : updated;
}
function fromRecords(pc, records) {
  const months = Map.groupBy(Object.values(records), r => r.date.slice(0, 7));
  const dailySales = {};
  for (const rows of months.values()) for (const row of salesBalances(rows)) {
    if (row.vivo.daily != null) dailySales[row.date] = row.vivo.daily;
  }
  for (const [date, amount] of Object.entries(pc.dailySales ?? {})) {
    if (!records[dayKey(pc.id, date)] || pc.dailyMetrics?.[date]) dailySales[date] = amount;
  }
  for (const date of Object.keys(pc.dailyMetrics ?? {})) {
    if (pc.dailySales?.[date] == null) delete dailySales[date];
  }
  return { ...pc, records, dailySales };
}
