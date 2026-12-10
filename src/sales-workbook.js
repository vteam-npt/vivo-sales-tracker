import { datesForPC, dayValues, salesFields, vivoSalesFields, withDayValues } from "./sales-entry.js";
import { dayKey, vivoModels } from "./preview/report-data.js";

const sheets = {
  "เขต": ["รหัสเขต", "ชื่อเขต"],
  "พนักงาน": ["รหัสเขต", "รหัสพนักงาน", "ชื่อ", "ชื่อเล่น", "ร้าน", "รหัสร้าน", "เป้ารายงานเดิม"],
  "เป้ารายเดือน": ["รหัสเขต", "รหัสพนักงาน", "เดือน (MM/YYYY)", "เป้ารายเดือน (บาท)"],
  "ยอดรายวัน": ["รหัสเขต", "รหัสพนักงาน", "วันที่ (DD/MM/YYYY)", ...Object.values(vivoSalesFields), "รายงานเดิม (JSON)"],
};
const legacyTargetsHeaders = sheets["เป้ารายเดือน"].map((header, i) => i === 2 ? "เดือน (YYYY-MM)" : header);
const oldDateHeaders = sheets["ยอดรายวัน"].map((header, i) => i === 2 ? "วันที่ (YYYY-MM-DD)" : header);
const legacySalesHeaders = [...oldDateHeaders.slice(0, 3), ...Object.values(salesFields), "รายงานเดิม (JSON)"];
const vivoModelKeys = new Set(vivoModels.map(model => model.key));

function vivoReport(report, previous) {
  if (!report) return null;
  const keep = (field, keyMatches) => {
    if (!report[field] && !previous?.[field]) return undefined;
    return Object.fromEntries([
      ...Object.entries(previous?.[field] ?? {}).filter(([key]) => !keyMatches(key)),
      ...Object.entries(report[field] ?? {}).filter(([key]) => keyMatches(key)),
    ]);
  };
  return { ...report,
    values: keep("values", key => !key.startsWith("oppo")),
    seriesMonthTotals: keep("seriesMonthTotals", key => !key.startsWith("oppo")),
    modelMonthTotals: keep("modelMonthTotals", key => vivoModelKeys.has(key)),
  };
}

async function createWorkbook() {
  const { default: Excel } = await import("exceljs/dist/exceljs.min.js");
  return new Excel.Workbook();
}

export async function exportWorkbook(districts) {
  const book = await createWorkbook();
  const [areas, people, targets, sales] = Object.entries(sheets).map(([name, columns]) => {
    const sheet = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = columns.map(header => ({ header, width: 24 }));
    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
    return sheet;
  });
  targets.getColumn(3).numFmt = "mm/yyyy";
  sales.getColumn(3).numFmt = "dd/mm/yyyy";
  for (const district of districts) {
    areas.addRow([district.id, district.name]);
    for (const pc of district.pcs) {
      const ids = [district.id, pc.id];
      people.addRow([...ids, pc.name, pc.nickname, pc.store, pc.code, pc.goal]);
      for (const [month, target] of Object.entries(pc.monthlyTargets ?? {}).sort()) {
        targets.addRow([...ids, new Date(month + "-01T00:00:00Z"), target]);
      }
      for (const date of [...datesForPC(pc)].sort()) {
        const values = dayValues(pc, date);
        const report = vivoReport(pc.records?.[dayKey(pc.id, date)]);
        if (report || Object.keys(vivoSalesFields).some(key => values[key] != null)) {
          sales.addRow([...ids, new Date(date + "T00:00:00Z"), ...Object.keys(vivoSalesFields).map(key => values[key]), report ? JSON.stringify(report) : null]);
        }
      }
    }
  }
  return book.xlsx.writeBuffer();
}

function requiredText(value) {
  if (typeof value !== "string" || !value.trim()) throw Error("ต้องกรอกข้อความ");
  return value.trim();
}

const optionalText = value => value == null || value === "" ? undefined : requiredText(value);

function number(value, units = false, optional = true) {
  if (value == null || value === "") {
    if (optional) return null;
    throw Error("ยังไม่ได้กรอกตัวเลข");
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || (units && !Number.isSafeInteger(value))) {
    throw Error(units ? "จำนวนเครื่องต้องเป็นจำนวนเต็มตั้งแต่ 0" : "ยอดเงินต้องเป็นตัวเลขตั้งแต่ 0");
  }
  return value;
}

function calendar(value, month = false) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    value = value.toISOString().slice(0, month ? 7 : 10);
  }
  if (typeof value === "string") {
    const match = (month ? /^(\d{1,2})\/(\d{4})$/ : /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/).exec(value.trim());
    if (match) value = month ? `${match[2]}-${match[1].padStart(2, "0")}`
      : `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  }
  const shape = month ? /^[1-9]\d{3}-(0[1-9]|1[0-2])$/ : /^[1-9]\d{3}-(0[1-9]|1[0-2])-\d{2}$/;
  if (typeof value !== "string" || !shape.test(value)) {
    throw Error(month ? "เดือนต้องเป็น MM/YYYY หรือ YYYY-MM" : "วันที่ต้องเป็น DD/MM/YYYY หรือ YYYY-MM-DD");
  }
  if (!month) {
    const date = new Date(value + "T00:00:00Z");
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) throw Error("วันที่ไม่มีในปฏิทิน");
  }
  return value;
}

function savedReport(value, id, date) {
  if (value == null || value === "") return null;
  let report;
  try { report = JSON.parse(requiredText(value)); }
  catch { throw Error("รูปแบบ JSON ของรายงานเดิมไม่ถูกต้อง"); }
  const validAmounts = fields => fields && typeof fields === "object" && !Array.isArray(fields) &&
    Object.values(fields).every(amount => amount === null || (typeof amount === "number" && Number.isFinite(amount)));
  if (report?.id !== id || report.date !== date || typeof report.label !== "string" || !validAmounts(report.values) ||
      [report.seriesMonthTotals, report.modelMonthTotals].some(fields => fields != null && !validAmounts(fields)) ||
      (report.target != null && (typeof report.target !== "number" || !Number.isFinite(report.target)))) {
    throw Error("ข้อมูลรายงานเดิมไม่ตรงกับรหัสพนักงาน วันที่ หรือรูปแบบยอด");
  }
  return report;
}

export async function readWorkbook(buffer, current) {
  const book = await createWorkbook();
  await book.xlsx.load(buffer);
  const next = structuredClone(current);
  const districts = new Map(next.map(district => [district.id, district]));
  const staff = new Map(next.flatMap(d => d.pcs.map(pc => [pc.id, { district: d, pc }])));
  const errors = [];
  const counts = { added: 0, updated: 0 };

  function read(name, keyFor, apply) {
    const sheet = book.getWorksheet(name);
    const matchesHeaders = headers => sheet && headers.every((header, i) => sheet.getRow(1).getCell(i + 1).value === header);
    const alternatives = name === "ยอดรายวัน" ? [oldDateHeaders, legacySalesHeaders]
      : name === "เป้ารายเดือน" ? [legacyTargetsHeaders] : [];
    const headers = [sheets[name], ...alternatives].find(matchesHeaders);
    if (!headers) {
      errors.push(`${name} แถว 1: ไม่พบชีตหรือหัวคอลัมน์ไม่ตรงกับไฟล์ที่ส่งออก`);
      return;
    }
    const seen = new Set();
    sheet.eachRow((row, index) => {
      if (index === 1) return;
      try {
        const cells = headers.map((_, i) => row.getCell(i + 1).value);
        if (cells.every(value => value == null || value === "")) return;
        const key = JSON.stringify(keyFor(cells));
        if (seen.has(key)) throw Error("รหัสและวันที่หรือเดือนซ้ำภายในไฟล์");
        seen.add(key);
        const result = apply(cells);
        if (result) counts[result]++;
      } catch (error) { errors.push(`${name} แถว ${index}: ${error.message}`); }
    });
  }

  function findPerson(districtId, pcId) {
    const person = staff.get(requiredText(pcId));
    if (!person || person.district.id !== requiredText(districtId)) throw Error("ไม่พบรหัสพนักงานในเขตที่ระบุ");
    return person.pc;
  }

  read("เขต", row => [requiredText(row[0])], ([rawId, rawName]) => {
    const id = requiredText(rawId), name = requiredText(rawName);
    const existing = districts.get(id);
    if (existing) {
      if (existing.name === name) return;
      existing.name = name;
      return "updated";
    }
    const district = { id, name, pcs: [] };
    districts.set(id, district);
    next.push(district);
    return "added";
  });
  read("พนักงาน", row => [requiredText(row[1])], ([area, rawId, rawName, nickname, store, code, goal]) => {
    const district = districts.get(requiredText(area));
    if (!district) throw Error("ไม่พบรหัสเขต");
    const id = requiredText(rawId);
    const data = { id, name: requiredText(rawName), nickname: optionalText(nickname), store: optionalText(store),
      code: optionalText(code), goal: number(goal) ?? undefined };
    const existing = staff.get(id);
    if (existing && existing.district !== district) throw Error("รหัสพนักงานนี้อยู่ในอีกเขต");
    if (existing) {
      if (Object.keys(data).every(key => data[key] === existing.pc[key])) return;
      Object.assign(existing.pc, data);
      return "updated";
    }
    district.pcs.push(data);
    staff.set(id, { district, pc: data });
    return "added";
  });
  read("เป้ารายเดือน", row => [requiredText(row[0]), requiredText(row[1]), calendar(row[2], true)], ([area, id, value, amount]) => {
    const pc = findPerson(area, id);
    const month = calendar(value, true), target = number(amount, false, false);
    const prior = pc.monthlyTargets?.[month];
    if (prior === target) return;
    pc.monthlyTargets = { ...pc.monthlyTargets, [month]: target };
    return prior == null ? "added" : "updated";
  });
  read("ยอดรายวัน", row => [requiredText(row[0]), requiredText(row[1]), calendar(row[2])], ([area, id, value, ...fields]) => {
    const pc = findPerson(area, id), date = calendar(value);
    const values = Object.fromEntries(Object.keys(vivoSalesFields).map((key, i) => [key, number(fields[i], key.endsWith("Units"))]));
    const key = dayKey(pc.id, date);
    const report = vivoReport(savedReport(fields.at(-1), pc.id, date));
    const exists = datesForPC(pc).has(date);
    const prior = dayValues(pc, date);
    if (!exists && !report && Object.values(values).every(value => value == null)) return;
    const sameReport = !report || JSON.stringify(report) === JSON.stringify(vivoReport(pc.records?.[key]));
    if (exists && sameReport && Object.keys(values).every(key => values[key] === prior[key])) return;
    Object.assign(pc, withDayValues(pc, date, { ...prior, ...values }));
    if (report) pc.records = { ...pc.records, [key]: vivoReport(report, pc.records?.[key]) };
    return exists ? "updated" : "added";
  });
  return { next: errors.length ? null : next, counts, errors };
}
