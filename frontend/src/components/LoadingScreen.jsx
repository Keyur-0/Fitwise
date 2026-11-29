import { useLanguage } from '../context/LanguageContext';

export default function LoadingScreen({ type = 'diet' }) {
  const { t } = useLanguage();
  const isWorkout = type === 'workout';

  const step1 = isWorkout
    ? (t('workoutPlan.loadingStep1') || t('plan.loadingStep1'))
    : t('plan.loadingStep1');
  const step2 = isWorkout
    ? (t('workoutPlan.loadingStep2') || t('plan.loadingStep2'))
    : t('plan.loadingStep2');
  const step3 = isWorkout
    ? (t('workoutPlan.loadingStep3') || t('plan.loadingStep3'))
    : t('plan.loadingStep3');

  return (
    <div className="py-12 sm:py-20 px-4 max-w-xl mx-auto text-center space-y-8 animate-fadeIn text-[#171A17]">
      {/* Animated Pulse Ring */}
      <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-emerald-100 animate-ping opacity-75" />
        <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#16A34A] to-emerald-400 p-0.5 shadow-xl shadow-emerald-600/20 flex items-center justify-center">
          <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center text-3xl">
            {isWorkout ? '🏋️' : '⚡'}
          </div>
        </div>
      </div>

      {/* Main Heading */}
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black text-[#171A17] tracking-tight">
          {t('plan.loadingTitle')}
        </h2>
        <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
          {t('plan.loadingSubtitle')}
        </p>
      </div>

      {/* Step Progress Checklist */}
      <div className="p-5 rounded-2xl bg-white border border-neutral-200 text-left space-y-3.5 shadow-xs">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
          <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center text-xs font-bold shrink-0">
            ✓
          </span>
          <span>{step1}</span>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
          <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center text-xs font-bold shrink-0">
            ✓
          </span>
          <span>{step2}</span>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
          <span className="w-5 h-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center text-xs font-black shrink-0 animate-spin">
            ⟳
          </span>
          <span className="font-semibold text-[#16A34A]">{step3}</span>
        </div>
      </div>

      <p className="text-xs text-neutral-500">
        {t('plan.loadingWait')}
      </p>
    </div>
  );
}
