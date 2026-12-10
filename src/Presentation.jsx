import React, { useState } from "react";
import { formatSalesAmount as money, formatSalesDate, getMonthlyForecast, getOverviewSales, sumSales, todayInBangkok } from "./sales-data";
import { dayKey, reportText } from "./preview/report-data";
import "./presentation.css";

export default function Presentation({ districts, demo, onGraph, onExit }) {
  const today = todayInBangkok();
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [activeDistrict, setActiveDistrict] = useState("");
  const [detail, setDetail] = useState(null);
  const dates = new Set([today]);
  for (const district of districts) for (const pc of district.pcs) {
    Object.keys(pc.dailySales ?? {}).forEach(date => dates.add(date));
    Object.values(pc.records ?? {}).forEach(record => dates.add(record.date));
  }
  const months = [...new Set([...dates].map(date => date.slice(0, 7)))].sort().reverse();
  const areas = districts.filter(d => !activeDistrict || activeDistrict === d.id);
  const matches = date => !month || date.startsWith(month);
  const allSales = getOverviewSales(areas);
  const sales = allSales.filter(row => matches(row.date));
  const forecast = getMonthlyForecast(allSales, today);
  const people = areas.flatMap(district => district.pcs.map(pc => ({ district, pc })));
  const recordedDates = new Set(sales.map(row => row.date));
  for (const { pc } of people) for (const report of Object.values(pc.records ?? {})) {
    if (matches(report.date)) recordedDates.add(report.date);
  }
  const columns = [...recordedDates].sort();
  const max = Math.max(1, ...sales.map(row => row.amount));
  const monthName = value => new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(value + "-01T00:00:00Z"));

  return <section className="present">
    <header className="present-head"><div><small>{demo ? "ข้อมูลตัวอย่าง" : "ข้อมูลยอดขาย"} · โหมดนำเสนอ</small><h1>ภาพรวมยอดขาย</h1></div>
      <div className="present-controls">
        <label>ช่วงเวลา<select aria-label="ช่วงเวลา" value={month} onChange={e => { setMonth(e.target.value); setDetail(null); }}>
          <option value="">ทุกเดือน</option>{months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}</select></label>
        <label>พื้นที่<select aria-label="พื้นที่" value={activeDistrict} onChange={e => { setActiveDistrict(e.target.value); setDetail(null); }}>
          <option value="">ทุกเขต</option>{districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <button onClick={onExit}>ออกจากโหมดนำเสนอ</button>
      </div>
    </header>
    <div className="present-kpis">
      <div><small>ยอดรวมช่วงที่เลือก</small><strong>{money(sumSales(sales))} <em>บาท</em></strong></div>
      <div><small>คาดการณ์สิ้นเดือนปัจจุบัน · {monthName(currentMonth)}</small><strong>{forecast.forecast == null ? "รอข้อมูล" : money(forecast.forecast)} {forecast.forecast != null && <em>บาท</em>}</strong></div>
      <div><small>พนักงานในพื้นที่ที่เลือก</small><strong>{people.length} <em>คน</em></strong></div>
    </div>
    <div className="present-plots">
      <section><h2>ยอดขายรายวัน <small>บาท</small></h2>
        {sales.length ? <div className="present-scroll"><div className="present-bars">{sales.map(row => <div key={row.date} title={formatSalesDate(row.date,true)}>
          <small>{money(row.amount)}</small><i style={{height: (row.amount / max * 82) + "px"}} /><span>{formatSalesDate(row.date)}</span>
        </div>)}</div></div> : <p>ยังไม่มียอดขายในช่วงนี้</p>}
      </section>
      <section><h2>ยอดขายตามเขต</h2>{areas.map(d => <div className="present-area" key={d.id}><span>{d.name}</span><strong>{money(sumSales(getOverviewSales([d]).filter(row => matches(row.date))))} บาท</strong></div>)}</section>
    </div>
    <section className="present-table"><h2>ยอดรายบุคคล <small>บาท</small></h2>
      <div className="present-scroll"><table><thead><tr><th>เขต / พนักงาน</th><th>รวม</th>{columns.map(date => <th key={date}>{formatSalesDate(date,!month)}</th>)}</tr></thead>
        <tbody>{people.map(({district,pc}) => <tr key={pc.id}><th scope="row"><button onClick={() => onGraph(district,pc)}>{pc.name}</button><small>{[district.name,pc.store,pc.code].filter(Boolean).join(" · ")}</small></th>
          <td>{money(sumSales(Object.entries(pc.dailySales ?? {}).filter(([date]) => matches(date)).map(([,amount]) => ({amount}))))}</td>
          {columns.map(date => {
            const amount = pc.dailySales?.[date];
            const record = pc.records?.[dayKey(pc.id,date)];
            const value = amount == null ? "—" : money(amount);
            return <td key={date}>{record ? <button aria-label={`ดูรายงาน ${pc.name} ${formatSalesDate(date)}`} onClick={() => setDetail({ date, pc, record })}>{value === "—" ? "รายงาน" : value}</button> : value}</td>;
          })}</tr>)}</tbody></table></div>
      {!people.length && <p>ยังไม่มีพนักงานในพื้นที่นี้</p>}
      {detail && <div className="present-report"><h3>รายงาน {detail.pc.name} · {formatSalesDate(detail.date,true)}</h3><button onClick={() => setDetail(null)}>ปิดรายงาน</button><pre>{reportText(detail.pc.records,detail.record)}</pre></div>}
    </section>
  </section>;
}
