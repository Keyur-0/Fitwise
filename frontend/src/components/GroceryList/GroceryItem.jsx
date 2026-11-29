import { useLanguage } from '../../context/LanguageContext';

export default function GroceryItem({ item, isChecked, onToggle }) {
  const { t } = useLanguage();

  if (!item) return null;

  return (
    <div
      onClick={() => onToggle(item.id)}
      role="checkbox"
      aria-checked={isChecked}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onToggle(item.id);
        }
      }}
      className={`group flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border transition-all duration-150 cursor-pointer min-h-[52px] select-none ${
        isChecked
          ? 'bg-neutral-50 border-neutral-200 text-neutral-400'
          : 'bg-white hover:bg-neutral-50 border-neutral-200 hover:border-emerald-300 text-[#171A17] shadow-2xs'
      }`}
    >
      {/* Left side: Touch-friendly Checkbox & Item Name */}
      <div className="flex items-center gap-3.5 min-w-0 text-left">
        <div
          className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 transition-colors border ${
            isChecked
              ? 'bg-[#16A34A] border-[#16A34A] text-white shadow-xs'
              : 'border-neutral-300 bg-white group-hover:border-[#16A34A] text-transparent'
          }`}
        >
          ✓
        </div>

        <div className="min-w-0">
          <p
            className={`text-sm sm:text-base font-semibold leading-snug truncate ${
              isChecked ? 'line-through text-neutral-400' : 'text-[#171A17] group-hover:text-[#16A34A]'
            }`}
          >
            {item.name}
          </p>

          {item.daysCount > 1 && (
            <p className="text-[10px] sm:text-[11px] text-neutral-500 mt-0.5">
              {t('grocery.daysTag', { count: item.daysCount })}
            </p>
          )}
        </div>
      </div>

      {/* Right side: Aggregated Quantity Pill */}
      <div className="shrink-0 text-right">
        <span
          className={`inline-block px-2.5 py-1 rounded-xl text-xs sm:text-sm font-bold tracking-tight border ${
            isChecked
              ? 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through'
              : 'bg-emerald-50 border-emerald-200 text-[#16A34A] font-mono shadow-2xs'
          }`}
        >
          {item.quantity}
        </span>
      </div>
    </div>
  );
}
