import React, { useState } from "react";
import { todayInBangkok } from "./sales-data";
import { dayValues, vivoSalesFields } from "./sales-entry";

export default function DailySalesForm({ district, pc, onSave, onClose, fieldRef, onReport }) {
  const [date, setDate] = useState(todayInBangkok);
  const [saved, setSaved] = useState(false);
  const values = dayValues(pc, date);

  function submit(event) {
    event.preventDefault();
    if (!date) return;
    const inputs = event.currentTarget.elements;
    const values = Object.fromEntries(Object.keys(vivoSalesFields).map(key => [
      key, inputs[key].value === "" ? null : inputs[key].valueAsNumber,
    ]));
    onSave({ districtId: district.id, pcId: pc.id, date, values });
    setSaved(true);
  }

  return (
    <section className="graph-form">
      <div className="graph-form__header">
        <h2 id="tool-heading">กรอกยอดรายวัน</h2>
        <button type="button" className="graph-form__close" aria-label="ปิดหน้าต่าง" onClick={onClose}>×</button>
      </div>
        <form onSubmit={submit}>
          <p className="graph-form__note">{pc.name} · {district.name}</p>
          <label>วันที่
            <input type="date" ref={fieldRef} required value={date} onChange={(event) => {
              setDate(event.target.value);
              setSaved(false);
            }} />
          </label>
          {Object.entries(vivoSalesFields).map(([key, label]) => {
            const units = key.endsWith("Units");
            return <label key={key + date}>{label}
              <input name={key} type="number" min="0" max="999999999999" step={units ? "1" : "0.01"}
                inputMode={units ? "numeric" : "decimal"} defaultValue={values[key] ?? ""} onChange={() => setSaved(false)} />
            </label>;
          })}
          <p className="graph-form__note">เว้นว่างเมื่อยังไม่กรอก หรือใส่ 0 เพื่อยืนยันว่าไม่มียอด</p>
          <div className="graph-form__actions">
            {onReport && <button type="button" onClick={onReport}>รายงานแบบคัดลอก</button>}
            <button type="submit" className="graph-form__primary">บันทึกยอดขาย</button>
          </div>
          <div role="status">{saved && <p className="graph-form__note">บันทึกยอดขายของ {pc.name} แล้ว</p>}</div>
        </form>
    </section>
  );
}
