import { useLanguage } from '../../context/LanguageContext';

export default function MealCard({ meal, index }) {
  const { t } = useLanguage();

  const mealIcons = {
    breakfast: '🍳',
    morning_snack: '🍎',
    lunch: '🥗',
    evening_snack: '🥜',
    dinner: '🍲'
  };

  const mealLabels = {
    breakfast: t('plan.meals.breakfast'),
    morning_snack: t('plan.meals.morning_snack'),
    lunch: t('plan.meals.lunch'),
    evening_snack: t('plan.meals.evening_snack'),
    dinner: t('plan.meals.dinner')
  };

  const icon = mealIcons[meal?.type] || '🍽️';
  const label = mealLabels[meal?.type] || meal?.type || `${t('plan.meals.breakfast')} ${index + 1}`;

  // If the meal object has top-level portion field or foods with quantities
  const portionText = meal?.portion || t('plan.portionDefault');

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-300 transition-all duration-200 flex flex-col justify-between space-y-4 group shadow-xs hover:shadow-sm text-left">
      <div className="space-y-3">
        {/* Header: Meal Slot Badge + Calories */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-black uppercase tracking-wider">
            <span>{icon}</span>
            <span>{label}</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-200 text-xs font-black text-[#171A17]">
            {meal?.calories} <span className="text-[10px] font-semibold text-neutral-500">kcal</span>
          </span>
        </div>

        {/* Meal Name */}
        <div>
          <h4 className="text-sm sm:text-base font-bold text-[#171A17] group-hover:text-[#16A34A] transition-colors leading-snug">
            {meal?.name}
          </h4>
          {portionText && (
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-neutral-500">
              <span className="font-semibold text-neutral-500">{t('plan.portionLabel')}:</span>
              <span className="text-neutral-700 font-medium">{portionText}</span>
            </div>
          )}
        </div>

        {/* Ingredients & Quantities List */}
        {Array.isArray(meal?.foods) && meal.foods.length > 0 && (
          <div className="border-t border-neutral-100 pt-2.5 space-y-1.5">
            <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
              {t('plan.ingredientsLabel')}:
            </p>
            <ul className="space-y-1 text-xs text-neutral-700">
              {meal.foods.map((food, fIdx) => (
                <li key={fIdx} className="flex items-start justify-between gap-2 leading-tight">
                  <div className="flex items-start gap-1.5">
                    <span className="text-[#16A34A] font-bold">•</span>
                    <span className="font-medium text-neutral-800">{food.name}</span>
                  </div>
                  {food.quantity && (
                    <span className="text-[11px] text-neutral-500 font-mono shrink-0">
                      {food.quantity}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Macro Split Footer */}
      <div className="grid grid-cols-3 gap-1.5 pt-3 border-t border-neutral-100 text-[11px] text-center font-bold">
        <div className="p-1.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[#16A34A]">
          <span className="text-[9px] text-neutral-500 block font-normal">{t('plan.proteinLabel')}</span>
          <span>{meal?.protein_g}g</span>
        </div>
        <div className="p-1.5 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-700">
          <span className="text-[9px] text-neutral-500 block font-normal">{t('plan.carbsLabel')}</span>
          <span>{meal?.carbs_g}g</span>
        </div>
        <div className="p-1.5 rounded-lg bg-teal-50/80 border border-teal-200 text-teal-700">
          <span className="text-[9px] text-neutral-500 block font-normal">{t('plan.fatLabel')}</span>
          <span>{meal?.fat_g}g</span>
        </div>
      </div>
    </div>
  );
}
