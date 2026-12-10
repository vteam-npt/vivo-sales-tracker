import React, { useState } from "react";
import { formatSalesAmount as money, formatSalesDate, getDailyTarget, getMonthlyForecast, getOverviewSales, getPCSales, sumSales, todayInBangkok } from "./sales-data";
import { datesForPC, dayValues, hasVivoDay, vivoSalesFields } from "./sales-entry";
import { calendarPages, dateLabel } from "./presentation-calendar";
import "./presentation.css";

const monthName = value => new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" })
  .format(new Date(value + "-01T00:00:00Z"));

function Pager({ label, pages, index, setIndex }) {
  const { start, last, month } = pages[index];
  return <nav className="present-pager" aria-label={label}>
    <button type="button" aria-label="หน้าก่อนหน้า" disabled={!index} onClick={() => setIndex(index - 1)}>‹</button>
    <span>{start}–{last} · {monthName(month)} · {index + 1}/{pages.length}</span>
    <button type="button" aria-label="หน้าถัดไป" disabled={index >= pages.length - 1} onClick={() => setIndex(index + 1)}>›</button>
  </nav>;
}

function Difference({ amount, target }) {
  const value = amount == null || target == null ? null : Math.round((amount - target) * 100) / 100;
  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  return <small className="present-diff" data-direction={direction}
    title={target == null ? "ยังไม่มีเป้ารายเดือน" : `เป้ารายวัน ${money(target)} บาท`}>
    {value == null ? "—" : value > 0 ? `↑ +${money(value)}` : value < 0 ? `↓ ${money(value)}` : "0"}
  </small>;
}

function PersonChart({ pc, dates, min, max }) {
  const range = max - min;
  const baseline = 100 * max / range;
  return <div className="present-person-chart" role="group" aria-label={`กราฟยอดขาย vivo ของ ${pc.name}`}
    style={{ "--chart-baseline": `${baseline}%` }}>
    {dates.map(date => {
      const amount = pc.dailySales?.[date];
      const caption = `${formatSalesDate(date, true)} · ${amount == null ? "ยังไม่มียอด" : money(amount) + " บาท"}`;
      const state = amount == null ? "missing" : amount === 0 ? "zero" : "recorded";
      const height = 100 * Math.abs(amount ?? 0) / range;
      return <div key={date} className="present-person-chart__point" tabIndex={0} role="img" aria-label={caption}
        data-date={date} data-state={state}
        style={{ "--bar-top": `${amount > 0 ? baseline - height : baseline}%`, "--bar-height": `${height}%` }}>
        <i aria-hidden="true" /><span aria-hidden="true">{caption}</span>
      </div>;
    })}
  </div>;
}

export default function Presentation({ districts, demo, onGraph, onExit }) {
  const today = todayInBangkok();
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [activeDistrict, setActiveDistrict] = useState("");
  const [detail, setDetail] = useState(null);
  const [chartPage, setChartPage] = useState(0);
  const [tablePage, setTablePage] = useState(0);
  const availableMonths = new Set([currentMonth]);
  for (const district of districts) for (const pc of district.pcs) {
    for (const date of datesForPC(pc)) if (hasVivoDay(pc, date)) availableMonths.add(date.slice(0, 7));
    for (const targetMonth of Object.keys(pc.monthlyTargets ?? {})) availableMonths.add(targetMonth);
  }
  const months = [...availableMonths].sort().reverse();
  const areas = districts.filter(d => !activeDistrict || activeDistrict === d.id);
  const matches = date => !month || date.startsWith(month);
  const allSales = getOverviewSales(areas);
  const sales = allSales.filter(row => matches(row.date));
  const forecast = getMonthlyForecast(allSales, today);
  const people = areas.flatMap(district => district.pcs.map(pc => ({ district, pc })));
  const visibleMonths = month ? [month] : [...months].reverse();
  const chartPages = calendarPages(visibleMonths);
  const tablePages = calendarPages(visibleMonths, true);
  const chartIndex = Math.min(chartPage, chartPages.length - 1);
  const tableIndex = Math.min(tablePage, tablePages.length - 1);
  const totalsByDate = new Map(sales.map(row => [row.date, row.amount]));
  const chartDays = chartPages[chartIndex].days;
  const { month: tableMonth, days: columns } = tablePages[tableIndex];
  let personMin = 0, personMax = 1;
  for (const { pc } of people) for (const date of columns) {
    const amount = pc.dailySales?.[date] ?? 0;
    personMin = Math.min(personMin, amount);
    personMax = Math.max(personMax, amount);
  }
  const max = Math.max(1, ...chartDays.map(date => totalsByDate.get(date) ?? 0));
  function resetPages() {
    setChartPage(0);
    setTablePage(0);
    setDetail(null);
  }

  return <section className="present">
    <header className="present-head"><div><small>{demo ? "ข้อมูลตัวอย่าง" : "ข้อมูลยอดขาย"} · โหมดนำเสนอ</small><h1>ภาพรวมยอดขาย</h1></div>
      <div className="present-controls">
        <label>ช่วงเวลา<select aria-label="ช่วงเวลา" value={month} onChange={e => { setMonth(e.target.value); resetPages(); }}>
          <option value="">ทุกเดือน</option>{months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}</select></label>
        <label>พื้นที่<select aria-label="พื้นที่" value={activeDistrict} onChange={e => { setActiveDistrict(e.target.value); resetPages(); }}>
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
      <section><header className="present-chart-head"><h2>ยอดขายรายวัน <small>บาท</small></h2>
        <Pager label="หน้ากราฟ" pages={chartPages} index={chartIndex} setIndex={setChartPage} /></header>
        <div className="present-scroll"><div className="present-bars">{chartDays.map(date => {
          const amount = totalsByDate.get(date);
          return <div key={date} title={formatSalesDate(date, true)}>
            <small>{amount == null ? "—" : money(amount)}</small>
            <i style={{ height: Math.max(0, (amount ?? 0) / max * 82) + "px" }} /><span>{dateLabel(date)}</span>
          </div>;
        })}</div></div>
      </section>
      <section><h2>ยอดขายตามเขต</h2>{areas.map(d => <div className="present-area" key={d.id}><span>{d.name}</span><strong>{money(sumSales(getOverviewSales([d]).filter(row => matches(row.date))))} บาท</strong></div>)}</section>
    </div>
    <section className="present-table"><h2>ยอดรายบุคคล <small>บาท</small></h2>
      <div className="present-scroll"><table><thead><tr><th>เขต / พนักงาน</th><th>Daily Target</th><th>Actual</th>{columns.map(date => <th key={date}>{formatSalesDate(date)}</th>)}<th>กราฟ 7 วัน</th><th>Forecast เดือนนี้</th></tr></thead>
        <tbody>{people.map(({district,pc}) => {
          const pcSales = getPCSales(pc);
          const { forecast } = getMonthlyForecast(pcSales, today);
          const tableTarget = pc.monthlyTargets?.[tableMonth];
          const dailyTarget = getDailyTarget(tableTarget);
          const monthlyTarget = pc.monthlyTargets?.[currentMonth];
          const shortfall = forecast != null && monthlyTarget != null
            ? Math.round((monthlyTarget - forecast) * 100) / 100 : 0;
          return <tr key={pc.id}><th scope="row"><button onClick={() => onGraph(district,pc)}>{pc.name}</button><small>{[district.name,pc.store,pc.code].filter(Boolean).join(" · ")}</small></th>
          <td className="present-target">
            {dailyTarget == null ? "—" : `${money(dailyTarget)} บาท/วัน`}
            <small>เป้ารายเดือน {tableTarget == null ? "—" : `${money(tableTarget)} บาท`}</small>
          </td>
          <td>{money(sumSales(pcSales.filter(({ date }) => matches(date))))}</td>
          {columns.map(date => {
            const amount = pc.dailySales?.[date];
            const value = amount == null ? "—" : money(amount);
            return <td key={date}>{hasVivoDay(pc, date) ? <button aria-label={`ดูรายงาน ${pc.name} ${formatSalesDate(date)}`} onClick={() => setDetail({ date, pc })}>{value}</button> : value}
              <Difference amount={amount} target={dailyTarget} /></td>;
          })}
          <td><PersonChart pc={pc} dates={columns} min={personMin} max={personMax} /></td>
          <td>{forecast == null ? "—" : money(forecast)}
            {shortfall > 0 && <small className="present-shortfall">(ขาด {money(shortfall)} บาท)</small>}</td></tr>;
        })}</tbody></table></div>
      <Pager label="หน้าตาราง" pages={tablePages} index={tableIndex}
        setIndex={index => { setTablePage(index); setDetail(null); }} />
      {!people.length && <p>ยังไม่มีพนักงานในพื้นที่นี้</p>}
      {detail && <DayDetail {...detail} onClose={() => setDetail(null)} />}
    </section>
  </section>;
}

function DayDetail({ pc, date, onClose }) {
  const values = dayValues(pc, date);
  return <div className="present-report">
    <header className="present-chart-head"><h3>รายงาน {pc.name} · {formatSalesDate(date, true)}</h3><button onClick={onClose}>ปิดรายงาน</button></header>
    <dl>{Object.entries(vivoSalesFields).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{values[key] == null ? "—" : money(values[key])}</dd></div>)}</dl>
  </div>;
}
