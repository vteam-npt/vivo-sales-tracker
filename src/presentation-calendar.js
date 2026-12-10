const weekdays = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

export function dateLabel(date) {
  const calendar = new Date(date + "T00:00:00Z");
  return `${weekdays[calendar.getUTCDay()]} (${calendar.getUTCDate()})`;
}

export function calendarPages(months, table = false) {
  return months.flatMap(month => {
    const [year, index] = month.split("-").map(Number);
    const end = new Date(Date.UTC(year, index, 0)).getUTCDate();
    const size = table ? 7 : 15;
    const starts = Array.from({ length: table ? Math.ceil(end / size) : 2 }, (_, i) => 1 + i * size);
    return starts.map(start => {
      const last = !table && start === 16 ? end : Math.min(start + size - 1, end);
      const days = Array.from({ length: last - start + 1 }, (_, offset) =>
        month + "-" + String(start + offset).padStart(2, "0"));
      return { month, start, last, days };
    });
  });
}
