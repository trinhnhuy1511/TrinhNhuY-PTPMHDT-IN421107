"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTodayLocal } from "../../shared/model/format.js";

const MONTH_NAMES = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
  "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

function toDateStr(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isNightBooked(date, ranges) {
  return ranges.some((range) => date >= range.check_in && date < range.check_out);
}

function rangeOverlapsBooked(start, end, ranges) {
  return ranges.some((range) => start < range.check_out && end > range.check_in);
}

export default function DateRangePicker({
  bookedRanges = [],
  checkIn,
  checkOut,
  onChange,
  onConflictWarning,
}) {
  const today = getTodayLocal();
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const days = useMemo(() => {
    const firstDay = new Date(viewDate.year, viewDate.month, 1);
    const leadingDays = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate();
    return [
      ...Array(leadingDays).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) =>
        toDateStr(viewDate.year, viewDate.month, index + 1),
      ),
    ];
  }, [viewDate]);

  function changeMonth(offset) {
    setViewDate((current) => {
      const date = new Date(current.year, current.month + offset, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  }

  function handleDayClick(date) {
    if (date < today) return;
    if (!checkIn || checkOut) {
      if (isNightBooked(date, bookedRanges)) {
        onConflictWarning("Ngày này đã có khách đặt phòng. Vui lòng chọn ngày khác.");
        return;
      }
      onChange(date, "");
      return;
    }
    if (date <= checkIn) {
      if (isNightBooked(date, bookedRanges)) {
        onConflictWarning("Ngày này đã có khách đặt phòng.");
        return;
      }
      onChange(date, "");
      return;
    }
    if (rangeOverlapsBooked(checkIn, date, bookedRanges)) {
      onConflictWarning("Khoảng ngày bạn chọn có chứa ngày đã được đặt. Một phòng không thể đặt trùng ngày.");
      return;
    }
    onChange(checkIn, date);
  }

  return (
    <div className="calendar-card">
      <div className="calendar-header">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>
          <ChevronLeft size={16} />
        </button>
        <strong style={{ color: "var(--navy-900)", fontSize: "0.96rem" }}>
          {MONTH_NAMES[viewDate.month]} {viewDate.year}
        </strong>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="calendar-weekdays">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => <div key={day}>{day}</div>)}
      </div>
      <div className="calendar-days">
        {days.map((date, index) => {
          if (!date) return <div key={`empty-${index}`} />;
          const isPast = date < today;
          const booked = isNightBooked(date, bookedRanges);
          const isCheckout = Boolean(checkIn && !checkOut && date > checkIn && !rangeOverlapsBooked(checkIn, date, bookedRanges));
          const isDisabled = isPast || (booked && !isCheckout);
          const classes = ["cal-day"];
          if (isPast) classes.push("disabled");
          else if (booked && !isCheckout) classes.push("booked");
          if (checkIn && checkOut && date > checkIn && date < checkOut) classes.push("in-range");
          if (date === checkIn || date === checkOut) classes.push("selected");
          return (
            <button
              key={date}
              type="button"
              disabled={isDisabled}
              className={classes.join(" ")}
              title={isPast ? "Ngày đã qua" : booked && !isCheckout ? "Đã có người đặt" : date}
              onClick={() => handleDayClick(date)}
            >
              {Number(date.slice(-2))}
            </button>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span><span className="legend-dot" style={{ background: "var(--navy-800)" }} />Đã chọn</span>
        <span><span className="legend-dot" style={{ background: "var(--navy-100)" }} />Khoảng ngày lưu trú</span>
        <span><span className="legend-dot" style={{ background: "#fee2e2", border: "1px solid #fecaca" }} />Đã có người đặt</span>
      </div>
    </div>
  );
}
