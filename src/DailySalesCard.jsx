// From Uiverse.io by NK2552003 - https://uiverse.io/NK2552003/silly-moth-73
// MIT License, Copyright (c) NK2552003 (Nitish)

import React, { useId, useState } from "react";
import { createPortal } from "react-dom";
import PCShortcuts from "./PCShortcuts";
import PCWheel from "./PCWheel";
import { formatSalesAmount, formatSalesDate, getMonthlyForecast, getPCSales, sumSales } from "./sales-data";
import "./daily-sales-card.css";

const chartHeight = 92;

export default function DailySalesCard({ pc, district, onSelectPC, onEntry, shortcutLayer, daysShown = 7 }) {
  const [expandedPC, setExpandedPC] = useState(null);
  const expanded = expandedPC === pc.id;
  const statsId = useId();
  const sales = getPCSales(pc);
  const { actual, forecast } = getMonthlyForecast(sales);

  return (
    <article className="sales-card">
      <header className="sales-card__header">
        <h2 id="tool-heading">ยอดขาย {pc.name}</h2>
      </header>
      <p className="sales-card__date">{district.name}</p>
      <dl className="sales-card__forecast" aria-label="ยอดขายเดือนนี้และคาดการณ์">
        <div><dt>ยอดสะสมเดือนนี้</dt><dd>{formatSalesAmount(actual)} บาท</dd></div>
        <div>
          <dt>คาดการณ์สิ้นเดือน</dt>
          <dd>{forecast === null ? "รอข้อมูลของเดือนนี้" : `${formatSalesAmount(forecast)} บาท`}</dd>
        </div>
      </dl>
      {sales.length > 0 ? (
        <SalesChart key={pc.id} sales={sales} expanded={expanded} statsId={statsId} daysShown={daysShown} />
      ) : (
        <p id={statsId} className="sales-card__empty">ยังไม่มีข้อมูลยอดขายสำหรับ PC นี้</p>
      )}
      {shortcutLayer && createPortal(
        <>
          <PCShortcuts onEntry={onEntry} expanded={expanded} detailsId={statsId} onDaily={() => {
          setExpandedPC(expanded ? null : pc.id);
          if (!expanded) requestAnimationFrame(() => {
            document.getElementById(statsId)?.scrollIntoView({ block: "start", behavior: "instant" });
          });
          }} />
          <PCWheel district={district} selected={pc.id} onSelect={next => {
            if (next.id !== pc.id) setExpandedPC(null);
            onSelectPC(next);
          }} />
        </>, shortcutLayer)}
    </article>
  );
}

function SalesChart({ sales, expanded, statsId, daysShown }) {
  const plotted = sales.slice(-daysShown);
  const [selectedDate, setSelectedDate] = useState(plotted.at(-1).date);
  const selected = plotted.find(({ date }) => date === selectedDate) ?? plotted.at(-1);
  const total = sumSales(plotted);
  const average = total / plotted.length;
  const best = plotted.reduce((highest, day) => day.amount > highest.amount ? day : highest);
  const chartMax = Math.max(1, best.amount * 1.15);
  const heightFor = (amount) => amount / chartMax * chartHeight;

  return (
    <>
      <div aria-live="polite">
        <p className="sales-card__range"><strong>{formatSalesAmount(selected.amount)}</strong> <span>บาท</span></p>
        <p className="sales-card__date">{formatSalesDate(selected.date, true)}</p>
      </div>

      <div className="sales-card__graph">
        <span className="sales-card__average">เฉลี่ย {formatSalesAmount(average)} บาท/วัน</span>
        <div className="sales-card__chart" role="group" aria-label="กราฟยอดขายรายวัน"
          style={{ "--plot-height": `${chartHeight}px`, "--average-height": `${heightFor(average)}px` }}>
          {plotted.map((day) => (
            <button type="button" className="sales-card__day" key={day.date} aria-pressed={selected.date === day.date}
              aria-label={`${formatSalesDate(day.date)} ${formatSalesAmount(day.amount)} บาท`}
              onClick={() => setSelectedDate(day.date)}>
              <span className="sales-card__bar" style={{ height: heightFor(day.amount) }}>
                {day.amount > 0 && selected.date === day.date && <span className="sales-card__dot" aria-hidden="true" />}
              </span>
              <span>{Number(day.date.slice(-2))}</span>
            </button>
          ))}
        </div>
      </div>

      <dl className="sales-card__list" aria-label="สรุปยอดขาย">
        <div><dt>ยอดรวม {plotted.length} วันที่แสดง</dt><dd>{formatSalesAmount(total)} บาท</dd></div>
        <div><dt>สูงสุด ({formatSalesDate(best.date)})</dt><dd>{formatSalesAmount(best.amount)} บาท</dd></div>
      </dl>
      <div id={statsId} className="sales-card__details" data-expanded={expanded} inert={!expanded}>
        <div className="sales-card__details-content">
          <dl className="sales-card__list" aria-label="รายละเอียดรายวัน">
            {sales.map(({ date, amount }) => (
              <div key={date}><dt>{formatSalesDate(date, true)}</dt><dd>{formatSalesAmount(amount)} บาท</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}
