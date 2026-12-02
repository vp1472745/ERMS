import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

function Select({
  label,
  options = [],
  placeholder = 'Select an option',
  error,
  required,
  value = '',
  onChange,
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  function handleSelect(optValue) {
    setOpen(false);
    if (onChange) {
      onChange({ target: { value: optValue } });
    }
  }

  return (
    <div className={`w-full relative ${className}`} ref={wrapperRef}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {label}
          {required && <span className="text-rose-500 ml-1">*</span>}
        </label>
      )}

      {/* Hidden input keeps native HTML required validation working */}
      {required && (
        <input
          tabIndex={-1}
          value={value || ''}
          onChange={() => {}}
          required
          className="absolute inset-x-0 bottom-0 h-9 opacity-0 pointer-events-none"
        />
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!open && wrapperRef.current) {
            const rect = wrapperRef.current.getBoundingClientRect();
            setOpenUp(window.innerHeight - rect.bottom < 240);
          }
          setOpen((prev) => !prev);
        }}
        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg outline-none transition flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
            : open
            ? 'border-slate-900 ring-2 ring-slate-200'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className={`truncate ${selectedOption ? 'text-slate-900' : 'text-slate-400'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-slate-700' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-60 overflow-y-auto py-1 ${
            openUp ? 'bottom-full mb-1.5' : 'mt-1.5'
          }`}
        >
          {placeholder && (
            <button
              type="button"
              onClick={() => handleSelect('')}
              className={`w-full px-3 py-2 text-sm text-left flex items-center justify-between transition cursor-pointer ${
                !value ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{placeholder}</span>
            </button>
          )}

          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                className={`w-full px-3 py-2 text-sm text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50 text-amber-900 font-medium'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export default Select;
