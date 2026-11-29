import { useLanguage } from '../../context/LanguageContext';

export default function DailyTotalCard({ totals = {}, targetNutrition = {}, dayNumber }) {
  const { t } = useLanguage();

  const calories = totals.calories ?? totals.calories_total ?? targetNutrition?.targetCalories;
  const protein = totals.protein_g ?? totals.protein ?? targetNutrition?.proteinG;
  const carbs = totals.carbs_g ?? totals.carbs ?? targetNutrition?.carbsG;
  const fat = totals.fat_g ?? totals.fat ?? targetNutrition?.fatG;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/80 pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            📊 {t('plan.dailyTotalLabel')}
          </span>
          <h4 className="text-sm sm:text-base font-extrabold text-[#171A17]">
            {t('plan.dailyTotalSummary', { day: dayNumber || '1' })}
          </h4>
        </div>
        <span className="text-[11px] text-neutral-500 font-medium">
          {t('plan.scheduledMealsNote')}
        </span>
      </div>

      {/* 4 Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
        {/* Total Calories */}
        <div className="p-3 rounded-xl bg-white border border-neutral-200">
          <span className="text-[10px] font-bold uppercase text-neutral-500 block mb-0.5">
            {t('plan.dailyCaloriesLabel')}
          </span>
          <span className="text-base sm:text-lg font-black text-[#171A17]">
            {calories?.toLocaleString()}
          </span>
          <span className="text-[10px] font-semibold text-neutral-500 ml-1">kcal</span>
        </div>

        {/* Total Protein */}
        <div className="p-3 rounded-xl bg-white border border-neutral-200">
          <span className="text-[10px] font-bold uppercase text-[#16A34A] block mb-0.5">
            {t('plan.proteinLabel')}
          </span>
          <span className="text-base sm:text-lg font-black text-[#171A17]">
            {protein}
          </span>
          <span className="text-[10px] font-semibold text-neutral-500 ml-1">g</span>
        </div>

        {/* Total Carbs */}
        <div className="p-3 rounded-xl bg-white border border-neutral-200">
          <span className="text-[10px] font-bold uppercase text-amber-700 block mb-0.5">
            {t('plan.carbsLabel')}
          </span>
          <span className="text-base sm:text-lg font-black text-[#171A17]">
            {carbs}
          </span>
          <span className="text-[10px] font-semibold text-neutral-500 ml-1">g</span>
        </div>

        {/* Total Fat */}
        <div className="p-3 rounded-xl bg-white border border-neutral-200">
          <span className="text-[10px] font-bold uppercase text-teal-700 block mb-0.5">
            {t('plan.fatLabel')}
          </span>
          <span className="text-base sm:text-lg font-black text-[#171A17]">
            {fat}
          </span>
          <span className="text-[10px] font-semibold text-neutral-500 ml-1">g</span>
        </div>
      </div>
    </div>
  );
}
