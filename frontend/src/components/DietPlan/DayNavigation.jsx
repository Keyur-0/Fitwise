import { useLanguage } from '../../context/LanguageContext';

export default function DayNavigation({
  days = [],
  activeDayIndex = 0,
  onSelectDay,
  viewMode = 'daily',
  onToggleViewMode,
}) {
  const { t } = useLanguage();

  const defaultDayNames = t('plan.daysList') || [
    'Monday (Day 1)',
    'Tuesday (Day 2)',
    'Wednesday (Day 3)',
    'Thursday (Day 4)',
    'Friday (Day 5)',
    'Saturday (Day 6)',
    'Sunday (Day 7)',
  ];

  return (
    <div className="space-y-3 text-left">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
          <h3 className="text-lg sm:text-xl font-bold text-[#171A17] tracking-tight">
            {t('plan.scheduleTitle')}
          </h3>
        </div>

        {/* View Mode Switcher */}
        <div 
          role="radiogroup" 
          aria-label="View Mode" 
          className="inline-flex rounded-xl bg-neutral-100 border border-neutral-200 p-1 self-start sm:self-auto shrink-0 shadow-inner"
        >
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === 'daily'}
            onClick={() => onToggleViewMode('daily')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer select-none flex items-center gap-1.5 ${
              viewMode === 'daily'
                ? 'bg-[#16A34A] text-white shadow-xs'
                : 'text-neutral-600 hover:text-[#171A17]'
            }`}
          >
            <span>{t('plan.dayView')}</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === 'full'}
            onClick={() => onToggleViewMode('full')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer select-none flex items-center gap-1.5 ${
              viewMode === 'full'
                ? 'bg-[#16A34A] text-white shadow-xs'
                : 'text-neutral-600 hover:text-[#171A17]'
            }`}
          >
            <span>{t('plan.fullWeek')}</span>
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Navigation Tabs (Only in Daily View) */}
      {viewMode === 'daily' && (
        <nav 
          aria-label="7-Day Schedule Navigation"
          className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin snap-x"
        >
          {days.map((dayItem, index) => {
            const isActive = activeDayIndex === index;
            const dayNum = dayItem.day || index + 1;
            const fallbackName = defaultDayNames[index] || `${t('plan.dayPrefix')} ${dayNum}`;
            const label = dayItem.day_name || fallbackName;

            return (
              <button
                key={dayNum}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectDay(index)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer snap-start flex items-center gap-2 select-none ${
                  isActive
                    ? 'bg-emerald-50 border-[#16A34A] text-[#16A34A] shadow-xs ring-1 ring-emerald-300 font-extrabold scale-[1.02]'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-[#171A17]'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  isActive ? 'bg-[#16A34A] text-white' : 'bg-neutral-200 text-neutral-600'
                }`}>
                  {dayNum}
                </span>
                <span>{t('plan.dayPrefix')} {dayNum}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
