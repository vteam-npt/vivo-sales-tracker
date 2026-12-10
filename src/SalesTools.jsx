import React, { useState } from "react";
import { getDailyTarget, todayInBangkok } from "./sales-data";
import { exportWorkbook, readWorkbook } from "./sales-workbook";

function Tool({ title, onClose, children }) {
  return <section className="graph-form">
    <div className="graph-form__header"><h2 id="tool-heading">{title}</h2>
      <button type="button" className="graph-form__close" aria-label="ปิดหน้าต่าง" onClick={onClose}>×</button>
    </div>
    {children}
  </section>;
}

const decimal = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function MonthlyTargets({ districts, onSave, onClose }) {
  const [month, setMonth] = useState(todayInBangkok().slice(0, 7));
  const [districtId, setDistrictId] = useState(districts.find(d => d.pcs.length)?.id ?? "");
  const [saved, setSaved] = useState(false);
  const district = districts.find(d => d.id === districtId);
  return <Tool title="กรอกเป้ารายเดือน" onClose={onClose}>
    <form onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      onSave(districtId, month, new Map(district.pcs.map(pc => [pc.id, fields.get(pc.id) === "" ? null : Number(fields.get(pc.id))])));
      setSaved(true);
    }} onChange={() => setSaved(false)}>
      <label>เดือน<input type="month" required value={month} onChange={event => setMonth(event.target.value)} /></label>
      <label>เขต<select value={districtId} onChange={event => setDistrictId(event.target.value)}>
        {!districts.some(d => d.pcs.length) && <option value="">ยังไม่มีพนักงาน</option>}
        {districts.filter(d => d.pcs.length).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select></label>
      {district?.pcs.map(pc => <TargetField key={month + pc.id} pc={pc} month={month} />)}
      <div className="graph-form__actions"><button className="graph-form__primary" disabled={!district || !month}>บันทึกเป้า</button></div>
      {saved && <p role="status">บันทึกเป้ารายเดือนแล้ว</p>}
    </form>
  </Tool>;
}

function TargetField({ pc, month }) {
  const [value, setValue] = useState(pc.monthlyTargets?.[month] ?? "");
  return <label>{pc.name} · เป้ารายเดือน (บาท)
    <input name={pc.id} type="number" value={value} min="0" max="999999999999" step=".01"
      onChange={event => setValue(event.target.value)} />
    <small>เป้ารายวัน {value === "" || !month ? "—" : decimal.format(getDailyTarget(Number(value))) + " บาท"}</small>
  </label>;
}

export function ExcelTools({ districts, onImport, onClose }) {
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    setStatus("");
    try {
      const buffer = await exportWorkbook(districts);
      const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `vivo-sales-${todayInBangkok()}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setStatus("ส่งออกไฟล์ Excel ไม่สำเร็จ"); }
    finally { setBusy(false); }
  }

  async function inspect(file) {
    setResult(null);
    setStatus("");
    if (!file) return;
    setBusy(true);
    try {
      if (!/\.xlsx$/i.test(file.name)) throw Error("กรุณาเลือกไฟล์ .xlsx");
      setResult(await readWorkbook(await file.arrayBuffer(), districts));
    } catch (error) {
      setStatus(error.message === "กรุณาเลือกไฟล์ .xlsx" ? error.message : "เปิดไฟล์ .xlsx ไม่สำเร็จ");
    } finally { setBusy(false); }
  }

  return <Tool title="นำเข้า–ส่งออก Excel" onClose={onClose}>
    <form onSubmit={event => event.preventDefault()}>
      <div className="graph-form__actions"><button type="button" disabled={busy} onClick={download}>ดาวน์โหลด Excel</button></div>
      <label>เลือกไฟล์ Excel เพื่อนำเข้า<input type="file" accept=".xlsx" disabled={busy}
        onChange={event => { const file = event.target.files[0]; event.target.value = ""; inspect(file); }} /></label>
      {result && <>
        <p role="status">รายการใหม่ {result.counts.added} · อัปเดต {result.counts.updated} · ข้อผิดพลาด {result.errors.length}</p>
        {!!result.errors.length && <ul>{result.errors.map((error, i) => <li key={i}>{error}</li>)}</ul>}
        <div className="graph-form__actions"><button type="button" className="graph-form__primary"
          disabled={busy || !result.next || !(result.counts.added + result.counts.updated)} onClick={() => {
            try {
              onImport(result.next);
              setStatus("นำเข้าข้อมูลแล้ว");
              setResult(null);
            } catch { setStatus("บันทึกข้อมูลนำเข้าไม่สำเร็จ"); }
          }}>ยืนยันและรวมข้อมูล</button></div>
      </>}
      <p role="status">{busy ? "กำลังประมวลผลไฟล์ Excel…" : status}</p>
    </form>
  </Tool>;
}
