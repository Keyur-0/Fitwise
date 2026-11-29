import { useLanguage } from '../../context/LanguageContext';
import GroceryItem from './GroceryItem';

export default function GroceryCategory({ category, checkedSet, onToggleItem }) {
  const { t } = useLanguage();

  if (!category || !Array.isArray(category.items) || category.items.length === 0) {
    return null;
  }

  const categoryTitle = t(category.translationKey) || category.id;
  const totalInCat = category.items.length;
  const checkedInCat = category.items.filter(item => checkedSet.has(item.id)).length;
  const isAllChecked = totalInCat > 0 && checkedInCat === totalInCat;

  return (
    <div className="rounded-3xl bg-white border border-neutral-200 p-4 sm:p-6 space-y-4 shadow-sm text-left">
      {/* Category Header */}
      <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xl sm:text-2xl" aria-hidden="true">
            {category.icon}
          </span>
          <h3 className="text-base sm:text-lg font-bold text-[#171A17] tracking-wide">
            {categoryTitle}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              isAllChecked
                ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                : 'bg-neutral-100 text-neutral-600 border-neutral-200'
            }`}
          >
            {checkedInCat > 0 ? `${checkedInCat}/${totalInCat}` : `${totalInCat}`}
          </span>
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-2.5">
        {category.items.map((item) => (
          <GroceryItem
            key={item.id}
            item={item}
            isChecked={checkedSet.has(item.id)}
            onToggle={onToggleItem}
          />
        ))}
      </div>
    </div>
  );
}
