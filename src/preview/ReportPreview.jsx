import React, { useState } from "react";
import { bangkokToday, dayKey, personReportLabel, reportDayBalances, reportPeriod, reportText, seriesKey, vivoBrands, vivoModels } from "./report-data";
import "./report-preview.css";

export default function ReportPreview({ district, pc, onSave, onClose }) {
  const [date, setDate] = useState(bangkokToday);
  return <section className="rp" aria-labelledby="tool-heading">
    <header className="rp-top"><div><small>พรีวิว · ข้อมูลจำลอง</small><h2 id="tool-heading">กรอกยอดรายวัน</h2></div><button onClick={onClose} aria-label="ปิดหน้าต่าง">×</button></header>
      <div className="rp-who"><div><strong>{pc.name}</strong><small>{[district.name, pc.store, pc.code].filter(Boolean).join(" · ")}</small></div>
        <label>วันที่รายงาน <input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} /></label>
      </div>
      <Entry key={pc.id + date} pc={pc} date={date} onSave={record => onSave(district.id, record)} />
  </section>;
}

function Entry({ pc, date, onSave }) {
  const records = pc.records ?? {};
  const existing = records[dayKey(pc.id,date)];
  const base = { id: pc.id, date, label: personReportLabel(pc), target: pc.goal ?? null, targetPeriod: reportPeriod(date) };
  const prior = reportDayBalances(records, { ...base, values: {} });
  const [values, setValues] = useState(existing?.values ?? {});
  const [series, setSeries] = useState(existing?.seriesMonthTotals ?? prior.seriesMonthTotals);
  const [model, setModel] = useState(existing?.modelMonthTotals ?? prior.modelMonthTotals);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const rec = { ...base, values, seriesMonthTotals: series, modelMonthTotals: model };
  const balance = reportDayBalances(records, rec);
  const output = reportText(records, rec);
  function input(label, key, data, setter, step = "1", required = false) {
    return <label key={key}>{label}<input type="number" min="0" max="999999999" step={step} required={required} inputMode={step === "1" ? "numeric" : "decimal"}
      value={data[key] ?? ""} placeholder="0" onChange={e => {
        const next = { ...data }; if (e.target.value === "") delete next[key]; else next[key] = e.target.valueAsNumber;
        setter(next); setStatus(""); setManual(false);
      }} /></label>;
  }
  async function submit(e) {
    e.preventDefault();
    try { onSave(rec); } catch { setStatus("บันทึกไม่ได้ โปรดตรวจพื้นที่จัดเก็บของเบราว์เซอร์"); return; }
    try { await navigator.clipboard.writeText(output); setManual(false); setStatus("บันทึกและคัดลอกแล้ว พร้อมวางในไลน์"); }
    catch { setManual(true); setStatus("บันทึกแล้ว เลือกข้อความด้านล่างเพื่อคัดลอก"); }
  }
  return <form className="rp-body" onSubmit={submit}>
    <div className="rp-target"><span>เป้า{base.targetPeriod === "H1" ? "ครึ่งเดือนแรก" : "ครึ่งเดือนหลัง"}</span><strong>{base.target?.toLocaleString("th-TH") ?? "—"} บาท</strong></div>
    {vivoBrands.map(b => <fieldset key={b.key}><legend>{b.label}</legend><div className="rp-fields">
      {input("จำนวนเครื่องวันนี้",b.units,values,setValues)}
      {input("ยอดเงินสะสมเดือนนี้ (บาท)",b.monthAmount,values,setValues,"0.01",b.key === "vivo")}
      {prior[b.key].opening == null && input("ยอดสะสมถึงเมื่อวาน (ถ้าทราบ)",b.priorAmount,values,setValues,"0.01")}
    </div><div className="rp-totals"><span>ยอดวันนี้ <b>{balance[b.key].daily?.toLocaleString("th-TH") ?? (values[b.monthAmount] != null ? "รอยอดเมื่อวาน" : "—")}{balance[b.key].daily != null && " บาท"}</b></span><span>สะสม <b>{balance[b.key].unitsTotal} เครื่อง</b></span></div></fieldset>)}
    <details><summary>จำนวนเครื่องสะสมแยกซีรีส์และรุ่น</summary>
      {vivoBrands.map(b => <React.Fragment key={b.key}><h4>ซีรีส์ {b.label}</h4><div className="rp-fields">{b.series.map((name,i) => input(name,seriesKey(b,i),series,setSeries))}</div></React.Fragment>)}
      <h4>รุ่นสินค้า</h4><div className="rp-fields">{vivoModels.map(m => input(m.label,m.key,model,setModel))}</div>
    </details>
    <details><summary>ดูข้อความที่จะคัดลอก</summary><pre>{output}</pre></details>
    {existing && <small>การบันทึกซ้ำจะแก้รายงานเดิมของวันนี้</small>}
    <button className="rp-save">บันทึกและคัดลอก</button>
    <p role="status" className="rp-status">{status}</p>
    {manual && <textarea readOnly aria-label="ข้อความสำหรับคัดลอก" value={output} onFocus={e => e.target.select()} />}
  </form>;
}
