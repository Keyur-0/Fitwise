import { useLanguage } from '../../context/LanguageContext';

export default function PlanDisclaimer() {
  const { t } = useLanguage();

  return (
    <aside 
      aria-label="Health & Nutrition Disclaimer"
      className="p-4 sm:p-5 rounded-2xl bg-neutral-50 border border-neutral-200 text-left space-y-2"
    >
      <div className="flex items-center gap-2 text-xs font-bold text-[#171A17]">
        <span className="text-amber-600 text-sm">⚠️</span>
        <span className="uppercase tracking-wider text-[11px] text-neutral-700">
          {t('plan.planDisclaimerTitle')}
        </span>
      </div>
      <p className="text-xs text-neutral-500 leading-relaxed">
        {t('plan.planDisclaimerText')}
      </p>
    </aside>
  );
}
