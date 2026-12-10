import React, { useState } from "react";
import { todayInBangkok } from "./sales-data";

export default function DailySalesForm({ district, pc, onSave, onClose, fieldRef }) {
  const [date, setDate] = useState(todayInBangkok);
  const [saved, setSaved] = useState(false);
  const existingAmount = pc.dailySales?.[date];

  function submit(event) {
    event.preventDefault();
    const amount = event.currentTarget.elements.amount.valueAsNumber;
    if (!date || !Number.isFinite(amount) || amount < 0) return;
    onSave({ districtId: district.id, pcId: pc.id, date, amount });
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
          <label>ยอดขาย (บาท)
            <input key={pc.id + date} name="amount" type="number" inputMode="decimal" min="0"
              step="0.01" required defaultValue={existingAmount ?? ""} onChange={() => setSaved(false)} />
          </label>
          {existingAmount !== undefined && !saved && <p className="graph-form__note">บันทึกอีกครั้งเพื่ออัปเดตยอดของวันที่เลือก</p>}
          <div className="graph-form__actions">
            <button type="submit" className="graph-form__primary">บันทึกยอดขาย</button>
          </div>
          <div role="status">{saved && <p className="graph-form__note">บันทึกยอดขายของ {pc.name} แล้ว</p>}</div>
        </form>
    </section>
  );
}
