import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTodayLocal } from '../../../utils/format.js';

const MONTH_NAMES = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toDateStr(year, monthIdx, day) {
  return `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
}

/**
 * Checks whether a single night `dateStr` falls inside any [check_in, check_out) booked range.
 */
function isNightBooked(dateStr, bookedRanges) {
  return bookedRanges.some((b) => dateStr >= b.check_in && dateStr < b.check_out);
}

/**
 * Checks whether selecting [start, end) overlaps any booked range.
 */
function rangeOverlapsBooked(start, end, bookedRanges) {
  return bookedRanges.some((b) => start < b.check_out && end > b.check_in);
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
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toDateStr(viewDate.year, viewDate.month, d));
    }
    return cells;
  }, [viewDate]);

  function prevMonth() {
    setViewDate((v) =>
      v.month === 0 ? { year: v.year - 1, month: 11 } : { year: v.year, month: v.month - 1 }
    );
  }

  function nextMonth() {
    setViewDate((v) =>
      v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 }
    );
  }

  function handleDayClick(dateStr) {
    if (dateStr < today) return;

    // Starting a new selection or resetting if both are chosen
    if (!checkIn || (checkIn && checkOut)) {
      if (isNightBooked(dateStr, bookedRanges)) {
        onConflictWarning?.('Ngày này đã có khách đặt phòng. Vui lòng chọn ngày khác.');
        return;
      }
      onChange(dateStr, '');
      return;
    }

    // Choosing checkOut after checkIn
    if (dateStr <= checkIn) {
      if (isNightBooked(dateStr, bookedRanges)) {
        onConflictWarning?.('Ngày này đã có khách đặt phòng.');
        return;
      }
      onChange(dateStr, '');
      return;
    }

    if (rangeOverlapsBooked(checkIn, dateStr, bookedRanges)) {
      onConflictWarning?.(
        'Khoảng ngày bạn chọn có chứa ngày đã được đặt. Một phòng không thể đặt trùng ngày.'
      );
      return;
    }

    onChange(checkIn, dateStr);
  }

  return (
    <div className="calendar-card">
      <div className="calendar-header">
        <button type="button" className="btn btn-outline btn-sm" onClick={prevMonth}>
          <ChevronLeft size={16} />
        </button>
        <strong style={{ color: 'var(--navy-900)', fontSize: '0.96rem' }}>
          {MONTH_NAMES[viewDate.month]} {viewDate.year}
        </strong>
        <button type="button" className="btn btn-outline btn-sm" onClick={nextMonth}>
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="calendar-weekdays">
        <div>T2</div>
        <div>T3</div>
        <div>T4</div>
        <div>T5</div>
        <div>T6</div>
        <div>T7</div>
        <div>CN</div>
      </div>

      <div className="calendar-days">
        {days.map((dateStr, idx) => {
          if (!dateStr) return <div key={`empty-${idx}`} />;

          const isPast = dateStr < today;
          const booked = isNightBooked(dateStr, bookedRanges);
          const isSelected = dateStr === checkIn || dateStr === checkOut;
          const inRange = checkIn && checkOut && dateStr > checkIn && dateStr < checkOut;

          // Note: a booked night CAN still be selected as a checkOut date if checkIn is earlier and nothing overlaps!
          const canBeCheckout = Boolean(checkIn && !checkOut && dateStr > checkIn && !rangeOverlapsBooked(checkIn, dateStr, bookedRanges));
          const isDisabled = isPast || (booked && !canBeCheckout);

          const classes = ['cal-day'];
          if (isPast) classes.push('disabled');
          else if (booked && !canBeCheckout) classes.push('booked');
          if (inRange) classes.push('in-range');
          if (isSelected) classes.push('selected');

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isDisabled}
              className={classes.join(' ')}
              title={
                isPast
                  ? 'Ngày đã qua'
                  : booked && !canBeCheckout
                  ? 'Đã có người đặt'
                  : dateStr
              }
              onClick={() => handleDayClick(dateStr)}
            >
              {Number(dateStr.split('-')[2])}
            </button>
          );
        })}
      </div>

      <div className="calendar-legend">
        <span>
          <span className="legend-dot" style={{ background: 'var(--navy-800)' }} />
          Đã chọn
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--navy-100)' }} />
          Khoảng ngày lưu trú
        </span>
        <span>
          <span className="legend-dot" style={{ background: '#fee2e2', border: '1px solid #fecaca' }} />
          Đã có người đặt
        </span>
      </div>
    </div>
  );
}
