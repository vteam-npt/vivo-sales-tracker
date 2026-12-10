// From Uiverse.io by anand_4957 - https://uiverse.io/anand_4957/lucky-dragon-87
// MIT License, Copyright (c) anand_4957 (Anand Kotadiya)

import React, { useId, useState } from "react";
import { formatSalesAmount, formatSalesDate, getMonthlyForecast, getOverviewSales } from "./sales-data";
import "./income-card.css";

export default function IncomeCard({ districts, daysShown = 7 }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const sales = getOverviewSales(districts);
  const plotted = sales.slice(-daysShown);
  const largest = Math.max(1, ...plotted.map(({ amount }) => amount));
  const { actual, forecast } = getMonthlyForecast(sales);

  return (
    <article className="income-card">
      <header className="income-card__summary">
        <h1>ภาพรวมรายได้</h1>
        <span className="income-card__amount">{formatSalesAmount(actual)} บาท</span>
        <p>ยอดสะสมเดือนนี้จากทุกเขต</p>
        <p className="income-card__forecast">
          คาดการณ์สิ้นเดือน{" "}
          {forecast === null ? <span>รอข้อมูลของเดือนนี้</span> : (
            <strong>{formatSalesAmount(forecast)} บาท</strong>
          )}
        </p>
        {forecast !== null && <p className="income-card__forecast-note">อิงค่าเฉลี่ยของวันที่บันทึกยอด</p>}
      </header>
      {plotted.length > 0 ? (
        <>
          <p className="income-card__chart-label">ยอดรวมรายวัน · {plotted.length} วันล่าสุดที่บันทึก</p>
          <div className="income-card__chart" role="group" aria-label="กราฟยอดขายรวมรายวัน">
            {plotted.map(({ date, amount }, index) => {
              const label = `${formatSalesDate(date, true)} ${formatSalesAmount(amount)} บาท`;
              return (
                <div className="income-card__day" key={date} role="img" aria-label={label} title={label}>
                  <span className="income-card__bar"
                    style={{ height: amount / largest * 82, "--income-bar-delay": `${index * 65}ms` }} />
                  <span>{plotted.length > 7 ? Number(date.slice(-2)) : formatSalesDate(date)}</span>
                </div>
              );
            })}
          </div>
          <div id={detailsId} className="income-card__details" data-expanded={expanded} inert={!expanded}>
            <div>
              <dl aria-label="ยอดขายรวมรายวัน">
                {sales.map(({ date, amount }) => (
                  <div key={date}><dt>{formatSalesDate(date, true)}</dt><dd>{formatSalesAmount(amount)} บาท</dd></div>
                ))}
              </dl>
            </div>
          </div>
          <button type="button" aria-controls={detailsId} aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>
            {expanded ? "ซ่อนรายละเอียด" : "ดูเพิ่มเติม"}
          </button>
        </>
      ) : (
        <p className="income-card__empty">ยังไม่มีรายการยอดขายที่บันทึก</p>
      )}
    </article>
  );
}
