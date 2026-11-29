import { useLanguage } from '../../context/LanguageContext';

export default function NutritionSummary({ nutrition, goal, activityLevel }) {
  const { t } = useLanguage();

  if (!nutrition) return null;

  return (
    <section 
      aria-label="Nutrition Summary"
      className="p-5 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-sm space-y-6 text-left"
    >
      {/* Blueprint Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A] block mb-1">
            {t('plan.blueprintHeader')}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#171A17]">
            {t('plan.blueprintTitle')}
          </h2>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-neutral-100 border border-neutral-200 text-xs font-semibold text-neutral-700 self-start sm:self-auto">
          {t('plan.strategy')} <span className="text-[#16A34A] font-bold">{nutrition.adjustmentType}</span>
        </div>
      </div>

      {/* 4 Key Target Cards (Calories, Protein, Carbs, Fat) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Daily Calories */}
        <div className="col-span-2 sm:col-span-1 p-4 sm:p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold tracking-wider text-[#16A34A]">
                🔥 {t('plan.dailyCaloriesLabel')}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-3xl sm:text-4xl font-black text-[#171A17]">
                {nutrition.targetCalories?.toLocaleString()}
              </span>
              <span className="text-xs sm:text-sm text-neutral-500 font-semibold">kcal</span>
            </div>
          </div>
          <p className="text-[11px] text-neutral-600 mt-3 pt-2 border-t border-emerald-200/60 truncate">
            {t('plan.calibratedFor', { goal: goal?.toLowerCase() || '' })}
          </p>
        </div>

        {/* Protein */}
        <div className="p-4 sm:p-5 rounded-2xl bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#16A34A]">🍗 {t('plan.proteinLabel')}</span>
              <span className="text-xs font-bold text-neutral-500">{nutrition.proteinPct}%</span>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-2xl sm:text-3xl font-black text-[#171A17]">{nutrition.proteinG}</span>
              <span className="text-sm font-bold text-neutral-500">g</span>
              <span className="text-xs text-neutral-400 ml-1">({nutrition.proteinKcal} kcal)</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-neutral-200">
            <div className="w-full bg-neutral-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#16A34A] h-1.5 rounded-full"
                style={{ width: `${nutrition.proteinPct}%` }}
              />
            </div>
            <p className="text-[10px] text-neutral-500 mt-1 truncate">{t('plan.proteinDesc')}</p>
          </div>
        </div>

        {/* Carbohydrates */}
        <div className="p-4 sm:p-5 rounded-2xl bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-700">🍚 {t('plan.carbsLabel')}</span>
              <span className="text-xs font-bold text-neutral-500">{nutrition.carbsPct}%</span>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-2xl sm:text-3xl font-black text-[#171A17]">{nutrition.carbsG}</span>
              <span className="text-sm font-bold text-neutral-500">g</span>
              <span className="text-xs text-neutral-400 ml-1">({nutrition.carbsKcal} kcal)</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-neutral-200">
            <div className="w-full bg-neutral-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-amber-500 h-1.5 rounded-full"
                style={{ width: `${nutrition.carbsPct}%` }}
              />
            </div>
            <p className="text-[10px] text-neutral-500 mt-1 truncate">{t('plan.carbsDesc')}</p>
          </div>
        </div>

        {/* Fats */}
        <div className="p-4 sm:p-5 rounded-2xl bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-700">🥑 {t('plan.fatLabel')}</span>
              <span className="text-xs font-bold text-neutral-500">{nutrition.fatPct}%</span>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-2xl sm:text-3xl font-black text-[#171A17]">{nutrition.fatG}</span>
              <span className="text-sm font-bold text-neutral-500">g</span>
              <span className="text-xs text-neutral-400 ml-1">({nutrition.fatKcal} kcal)</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-neutral-200">
            <div className="w-full bg-neutral-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-teal-600 h-1.5 rounded-full"
                style={{ width: `${nutrition.fatPct}%` }}
              />
            </div>
            <p className="text-[10px] text-neutral-500 mt-1 truncate">{t('plan.fatDesc')}</p>
          </div>
        </div>
      </div>

      {/* Secondary Metabolic Baseline (BMR & TDEE) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-neutral-700">{t('plan.bmrLabel')}</p>
            <p className="text-[11px] text-neutral-500">{t('plan.bmrDesc')}</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-black text-[#171A17]">{nutrition.bmr?.toLocaleString()}</span>
            <span className="text-xs text-neutral-500 font-semibold ml-1">kcal</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-neutral-700">{t('plan.tdeeLabel')}</p>
            <p className="text-[11px] text-neutral-500">{t('plan.tdeeDesc', { activity: activityLevel || '' })}</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-black text-[#16A34A]">{nutrition.tdee?.toLocaleString()}</span>
            <span className="text-xs text-neutral-500 font-semibold ml-1">kcal</span>
          </div>
        </div>
      </div>
    </section>
  );
}
