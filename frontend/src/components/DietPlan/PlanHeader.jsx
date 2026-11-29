import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import Button from '../Button';

export default function PlanHeader({
  name,
  goal,
  hasGeneratedPlan,
  planLanguage,
  onReset,
  onOpenGroceryList,
}) {
  const { t, languages } = useLanguage();
  const [printError, setPrintError] = useState(null);

  const langLabel = languages[planLanguage]?.nativeLabel || planLanguage?.toUpperCase();

  const handlePrint = () => {
    try {
      setPrintError(null);
      window.print();
    } catch (err) {
      console.error('PDF / Print Error:', err);
      setPrintError(t('plan.downloadError') || 'Unable to print plan.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Action Controls */}
      <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#16A34A] text-white flex items-center justify-center font-black text-xl shrink-0 shadow-sm">
            ✓
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#171A17] tracking-wide">
                {hasGeneratedPlan ? (t('plan.planSuccess') || '7-Day Plan Ready') : (t('plan.targetsCalculated') || 'Targets Calculated')}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#16A34A] text-[11px] font-bold border border-emerald-200">
                7 Days
              </span>
              {langLabel && (
                <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 text-[11px] font-medium border border-neutral-200">
                  {langLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-[#16A34A] font-semibold mt-0.5">
              Fitwise AI Diet Blueprint
            </p>
          </div>
        </div>

        {/* Action Buttons: Shopping List, Download PDF & Reset */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0 w-full sm:w-auto">
          {hasGeneratedPlan && onOpenGroceryList && (
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenGroceryList}
              className="flex-1 sm:flex-none justify-center gap-1.5 text-xs"
              aria-label={t('grocery.viewButton') || 'Grocery List'}
            >
              <span aria-hidden="true">🛒</span>
              <span>{t('grocery.viewButton') || 'Grocery List'}</span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrint}
            className="flex-1 sm:flex-none justify-center gap-1.5 text-xs"
            aria-label={t('plan.downloadPdf') || 'Print / Save PDF'}
            title={t('plan.downloadPdfSubtitle')}
          >
            <span aria-hidden="true">📄</span>
            <span>{t('plan.downloadPdf') || 'Print / PDF'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onReset}
            className="flex-1 sm:flex-none justify-center text-xs"
          >
            {t('plan.newRequest') || '↺ New Plan'}
          </Button>
        </div>
      </div>

      {/* Friendly error alert if print fails */}
      {printError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3 animate-fadeIn">
          <span>⚠️ {printError}</span>
          <button
            type="button"
            onClick={() => setPrintError(null)}
            className="text-amber-700 hover:text-amber-900 font-bold text-sm px-1 cursor-pointer"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Title Section */}
      <div className="text-center space-y-2 py-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-semibold">
          <span>⚡ Fitwise AI Nutrition Blueprint</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-[#171A17] tracking-tight">
          {hasGeneratedPlan ? (t('plan.headingFull') || 'Your 7-Day Personalized Meal Plan') : (t('plan.headingTargetsOnly') || 'Your Daily Nutrition Blueprint')}
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 max-w-xl mx-auto">
          {t('plan.tailoredFor') || 'Tailored for'}{' '}
          <span className="text-[#16A34A] font-bold">{name}</span>{' '}
          {t('plan.toAchieve') || 'to achieve'}{' '}
          <span className="text-[#171A17] font-semibold">{goal}</span>.
        </p>
      </div>
    </div>
  );
}
