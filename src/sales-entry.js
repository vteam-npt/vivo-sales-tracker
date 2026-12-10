import { dayKey, salesBalances } from "./preview/report-data.js";

export const vivoSalesFields = {
  vivoAmount: "ยอดขาย vivo (บาท)",
  vivoUnits: "จำนวนเครื่อง vivo",
};

export const salesFields = {
  ...vivoSalesFields,
  oppoAmount: "ยอดขาย OPPO (บาท)",
  oppoUnits: "จำนวนเครื่อง OPPO",
};

export function dayValues(pc, date) {
  const record = pc.records?.[dayKey(pc.id, date)];
  const saved = pc.dailyMetrics?.[date];
  const sameMonth = row => row.date.slice(0, 7) === date.slice(0, 7);
  const balance = !saved && record && salesBalances(Object.values(pc.records).filter(sameMonth))
    .find(row => row.date === date);
  return {
    vivoAmount: pc.dailySales?.[date] ?? null,
    vivoUnits: saved ? saved.vivoUnits ?? null : record?.values.vivoUnits ?? null,
    oppoAmount: saved ? saved.oppoAmount ?? null : balance?.oppo?.daily ?? null,
    oppoUnits: saved ? saved.oppoUnits ?? null : record?.values.oppoUnits ?? null,
  };
}

export function withDayValues(pc, date, values) {
  const dailySales = { ...pc.dailySales };
  if (values.vivoAmount == null) delete dailySales[date];
  else dailySales[date] = values.vivoAmount;
  return { ...pc, dailySales, dailyMetrics: { ...pc.dailyMetrics, [date]: {
    vivoUnits: values.vivoUnits ?? null,
    oppoAmount: values.oppoAmount ?? null,
    oppoUnits: values.oppoUnits ?? null,
  } } };
}

export function datesForPC(pc) {
  return new Set([
    ...Object.keys(pc.dailySales ?? {}),
    ...Object.keys(pc.dailyMetrics ?? {}),
    ...Object.values(pc.records ?? {}).map(record => record.date),
  ]);
}

export function hasVivoDay(pc, date) {
  const metrics = pc.dailyMetrics?.[date];
  const units = metrics ? metrics.vivoUnits : pc.records?.[dayKey(pc.id, date)]?.values.vivoUnits;
  return pc.dailySales?.[date] != null || units != null;
}
