import React, { useState } from "react";

export default function GraphMenuForm({ kind, districts, districtId, onSave, onClose, fieldRef }) {
  const addingPC = kind === "add-pc";
  const [selectedDistrict, setSelectedDistrict] = useState(
    districts.some(({ id }) => id === districtId) ? districtId : districts[0]?.id ?? "",
  );
  const [error, setError] = useState("");
  const title = addingPC ? "เพิ่ม PC" : "เพิ่มเขต";

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get("name").trim();
    const district = districts.find(({ id }) => id === selectedDistrict);
    const entries = addingPC ? district?.pcs : districts;
    if (!name) {
      setError("กรุณากรอกชื่อ");
    } else if (!entries) {
      setError("กรุณาเลือกเขต");
    } else if (entries.some((entry) => entry.name.toLocaleLowerCase("th") === name.toLocaleLowerCase("th"))) {
      setError(addingPC ? "มีชื่อ PC นี้ในเขตที่เลือกแล้ว" : "มีชื่อเขตนี้แล้ว");
    } else {
      onSave({ id: crypto.randomUUID(), name }, selectedDistrict);
    }
  }

  return (
    <section className="graph-form">
      <div className="graph-form__header">
        <h2 id="tool-heading">{title}</h2>
        <button type="button" className="graph-form__close" aria-label="ปิดหน้าต่าง" onClick={onClose}>×</button>
      </div>
      {addingPC && districts.length === 0 ? (
        <p>กรุณาเพิ่มเขตก่อนเพิ่ม PC</p>
      ) : (
        <form onSubmit={submit}>
          {addingPC && (
            <label>เขต
              <select value={selectedDistrict} onChange={(event) => { setSelectedDistrict(event.target.value); setError(""); }}>
                {districts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          )}
          <label>{addingPC ? "ชื่อ PC" : "ชื่อเขต"}
            <input ref={fieldRef} name="name" maxLength={60} required autoComplete="off" onChange={() => setError("")} />
          </label>
          {error && <p className="graph-form__error" role="alert">{error}</p>}
          <div className="graph-form__actions">
            <button type="button" onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="graph-form__primary">{title}</button>
          </div>
        </form>
      )}
    </section>
  );
}
