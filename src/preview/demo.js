import { bangkokToday, dayKey, personReportLabel, salesBalances } from "./report-data";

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
  const month = bangkokToday().slice(0,7);
  const districts = Array.isArray(saved) ? saved : demoPeople.map((group, i) => ({
    id: "area-" + i, name: "เขต " + (i + 1),
    pcs: group.map(([name, store, code]) => ({ id: code, name, store, code, goal: 225000 })),
  }));
  return districts.map((district, i) => ({ ...district, pcs: district.pcs.map((pc, j) => {
    if (!demoPeople.flat().some(([, , code]) => code === pc.id)) return pc;
    const records = { ...pc.records };
    const dates = Array.from({ length: 15 }, (_, n) => month + "-" + String(n + 1).padStart(2, "0"));
    const totals = { vivo: 0, oppo: 0 };
    dates.forEach((date, n) => {
      const key = dayKey(pc.id, date), existing = records[key];
      const values = {};
      for (const [k, brand] of ["vivo", "oppo"].entries()) {
        const amount = brand + "MonthAmount", prior = brand + "PriorAmount", units = brand + "Units";
        if (existing) { totals[brand] = existing.values[amount] ?? totals[brand]; continue; }
        const count = k ? (n + i + j) % 3 : 1 + ((n * 7 + i + j) % 4);
        let increment = count * (4990 + ((n + 2*i + j + k) % 5) * 850);
        // Fill gaps leading up to a saved amount without overwriting that report.
        const next = dates.slice(n+1).map(d => records[dayKey(pc.id,d)]).find(r => r?.values[amount] != null);
        if (next) {
          const days = Number(next.date.slice(-2)) - (n+1);
          increment = Math.max(0, Math.floor(((next.values[prior] ?? next.values[amount]) - totals[brand]) / days));
        }
        totals[brand] += increment;
        values[amount] = totals[brand]; values[units] = count;
      }
      if (!existing) records[key] = { id: pc.id, label: personReportLabel(pc), date, values };
    });
    return fromRecords(pc, records);
  }) }));
}
export function withRecord(pc, record) {
  const records = { ...pc.records, [dayKey(pc.id, record.date)]: record };
  return fromRecords(pc, records);
}
function fromRecords(pc, records) {
  const months = Map.groupBy(Object.values(records), r => r.date.slice(0, 7));
  const dailySales = {};
  for (const rows of months.values()) for (const row of salesBalances(rows)) {
    if (row.vivo.daily != null) dailySales[row.date] = row.vivo.daily;
  }
  return { ...pc, records, dailySales };
}
