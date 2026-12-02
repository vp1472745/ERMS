import DatePicker from './DatePicker';

function Input({ label, error, required, type = 'text', className = '', ...rest }) {
  if (type === 'date') {
    return (
      <DatePicker
        label={label}
        error={error}
        required={required}
        className={className}
        {...rest}
      />
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1">
          {label}
          {required && <span className="text-rose-500 ml-1">*</span>}
        </label>
      )}
      <input
        type={type}
        required={required}
        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg outline-none transition ${
          error
            ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
            : 'border-slate-300 focus:border-slate-900 focus:ring-2 focus:ring-slate-200'
        }`}
        {...rest}
      />
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export default Input;
