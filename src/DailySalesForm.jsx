import React, { useState } from "react";
import { todayInBangkok } from "./sales-data";

export default function DailySalesForm({ districts, districtId, onSave, onClose, fieldRef }) {
  const available = districts.filter(({ pcs }) => pcs.length);
  const initialDistrict = available.find(({ id }) => id === districtId) ?? available[0];
  const [district, setDistrict] = useState(initialDistrict?.id ?? "");
  const [pcId, setPC] = useState(initialDistrict?.pcs[0]?.id ?? "");
  const [date, setDate] = useState(todayInBangkok);
  const [saved, setSaved] = useState(false);
  const selectedDistrict = available.find(({ id }) => id === district);
  const selectedPC = selectedDistrict?.pcs.find(({ id }) => id === pcId);
  const existingAmount = selectedPC?.dailySales?.[date];

  function submit(event) {
    event.preventDefault();
    const amount = event.currentTarget.elements.amount.valueAsNumber;
    if (!selectedPC || !date || !Number.isFinite(amount) || amount < 0) return;
    onSave({ districtId: district, pcId, date, amount });
    setSaved(true);
  }

  return (
    <section className="graph-form">
      <div className="graph-form__header">
        <h2 id="tool-heading">กรอกยอดรายวัน</h2>
        <button type="button" className="graph-form__close" aria-label="ปิดหน้าต่าง" onClick={onClose}>×</button>
      </div>
      {selectedDistrict ? (
        <form onSubmit={submit}>
          <label>เขต
            <select ref={fieldRef} value={district} onChange={(event) => {
              const next = available.find(({ id }) => id === event.target.value);
              setDistrict(next.id);
              setPC(next.pcs[0].id);
              setSaved(false);
            }}>
              {available.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label>พนักงาน (PC)
            <select value={pcId} onChange={(event) => { setPC(event.target.value); setSaved(false); }}>
              {selectedDistrict.pcs.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label>วันที่
            <input type="date" required value={date} onChange={(event) => {
              setDate(event.target.value);
              setSaved(false);
            }} />
          </label>
          <label>ยอดขาย (บาท)
            <input key={pcId + date} name="amount" type="number" inputMode="decimal" min="0"
              step="0.01" required defaultValue={existingAmount ?? ""} onChange={() => setSaved(false)} />
          </label>
          {existingAmount !== undefined && !saved && <p className="graph-form__note">บันทึกอีกครั้งเพื่ออัปเดตยอดของวันที่เลือก</p>}
          <div className="graph-form__actions">
            <button type="submit" className="graph-form__primary">บันทึกยอดขาย</button>
          </div>
          <div role="status">{saved && <p className="graph-form__note">บันทึกยอดขายของ {selectedPC.name} แล้ว</p>}</div>
        </form>
      ) : <p>เพิ่มเขตและพนักงานจากเมนูจัดการก่อนกรอกยอดขาย</p>}
    </section>
  );
}
