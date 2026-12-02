import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateString(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function DatePicker({
  label,
  value = '',
  onChange,
  placeholder = 'Select date',
  error,
  required,
  className = '',
  disabled = false,
}) {
  const today = new Date();
  const initialDate = value ? new Date(`${value}T00:00:00`) : today;

  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [viewYear, setViewYear] = useState(
    Number.isNaN(initialDate.getTime()) ? today.getFullYear() : initialDate.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    Number.isNaN(initialDate.getTime()) ? today.getMonth() : initialDate.getMonth()
  );

  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function openCalendar() {
    if (disabled) return;
    if (!open && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 330);
    }
    if (value) {
      const parsed = new Date(`${value}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setViewYear(parsed.getFullYear());
        setViewMonth(parsed.getMonth());
      }
    }
    setOpen((prev) => !prev);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function pickDate(dateStr) {
    setOpen(false);
    if (onChange) {
      onChange({ target: { value: dateStr } });
    }
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayStr = toDateString(today.getFullYear(), today.getMonth(), today.getDate());

  const blanks = Array.from({ length: firstDayOfMonth });
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className={`w-full relative ${className}`} ref={wrapperRef}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {label}
          {required && <span className="text-rose-500 ml-1">*</span>}
        </label>
      )}

      {required && (
        <input
          tabIndex={-1}
          value={value || ''}
          onChange={() => {}}
          required
          className="absolute inset-x-0 bottom-0 h-9 opacity-0 pointer-events-none"
        />
      )}

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={openCalendar}
          className={`w-full px-3 py-2 text-sm bg-white border rounded-lg outline-none transition flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 ${
            error
              ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
              : open
              ? 'border-slate-900 ring-2 ring-slate-200'
              : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <span className={`flex items-center gap-2 truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{value ? formatDisplayDate(value) : placeholder}</span>
          </span>

          {value && !required && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                pickDate('');
              }}
              className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
              title="Clear date"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
        </button>
      </div>

      {open && (
        <div
          className={`absolute left-0 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-3.5 ${
            openUp ? 'bottom-full mb-1.5' : 'mt-1.5'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-slate-900">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {WEEK_DAYS.map((day) => (
              <span key={day} className="text-[11px] font-medium text-slate-400 py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {blanks.map((_, idx) => (
              <div key={`blank-${idx}`} />
            ))}
            {days.map((day) => {
              const dateStr = toDateString(viewYear, viewMonth, day);
              const isSelected = value === dateStr;
              const isToday = todayStr === dateStr;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => pickDate(dateStr)}
                  className={`h-8 w-8 mx-auto rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? 'bg-slate-900 text-white font-semibold'
                      : isToday
                      ? 'bg-amber-100 text-amber-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => pickDate(todayStr)}
              className="text-xs font-medium text-amber-600 hover:text-amber-700 cursor-pointer"
            >
              Today
            </button>
            {value && (
              <button
                type="button"
                onClick={() => pickDate('')}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export default DatePicker;

