export default function FormInput({
  label,
  id,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  required = false,
  error,
  helper,
  unit,
  min,
  max,
  step
}) {
  return (
    <div className="w-full space-y-1.5 text-left">
      <div className="flex items-center justify-between">
        <label htmlFor={id || name} className="block text-xs font-bold uppercase tracking-wider text-[#171A17]">
          {label} {required && <span className="text-[#16A34A]">*</span>}
        </label>
        {unit && (
          <span className="text-[11px] font-semibold text-neutral-600 px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200">
            {unit}
          </span>
        )}
      </div>

      <div className="relative">
        <input
          id={id || name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-[#171A17] text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 transition-all shadow-xs ${
            error
              ? 'border-rose-500 focus:ring-rose-500/20 focus:border-rose-500'
              : 'border-neutral-300 hover:border-neutral-400 focus:border-[#16A34A] focus:ring-[#16A34A]/20'
          }`}
        />
      </div>

      {error ? (
        <p className="text-xs text-rose-600 font-medium flex items-center gap-1 mt-1">
          <span>⚠️</span> {error}
        </p>
      ) : helper ? (
        <p className="text-[11px] text-neutral-500 mt-1">{helper}</p>
      ) : null}
    </div>
  );
}
