import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { gymConfig } from '../config/gymConfig';
import Button from '../components/Button';
import PrintWorkoutView from '../components/WorkoutPlan/PrintWorkoutView';

export default function WorkoutPlan({ customerData, onReset }) {
  const { t } = useLanguage();
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'full'

  if (!customerData) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-neutral-500">{t('workoutPlan.noData') || 'No workout data found.'}</p>
        <Button onClick={onReset}>{t('workoutPlan.newWorkout') || 'Create Workout Routine'}</Button>
      </div>
    );
  }

  const {
    name,
    age,
    gender,
    height,
    weight,
    fitnessGoal,
    goal,
    experienceLevel,
    workoutLocation,
    equipment,
    daysPerWeek,
    durationMins,
    injuries,
    preferredExercises,
    plan,
    planLanguage,
  } = customerData;

  const effectiveGoal = fitnessGoal || goal || 'General Fitness';
  const hasGeneratedPlan = Boolean(plan && Array.isArray(plan.days) && plan.days.length === 7);

  const handlePrint = () => {
    window.print();
  };

  const defaultDays = [
    'Monday (Day 1)',
    'Tuesday (Day 2)',
    'Wednesday (Day 3)',
    'Thursday (Day 4)',
    'Friday (Day 5)',
    'Saturday (Day 6)',
    'Sunday (Day 7)',
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DEDICATED PRINT-FRIENDLY PDF VIEW (Hidden on screen, active on print) */}
      {/* ========================================================================= */}
      <PrintWorkoutView customerData={customerData} gymConfig={gymConfig} />

      {/* ========================================================================= */}
      {/* 2. INTERACTIVE SCREEN VIEW (Active on screen, hidden on print) */}
      {/* ========================================================================= */}
      <div className="screen-workout-view print:hidden max-w-4xl mx-auto py-4 sm:py-8 px-3 sm:px-4 space-y-8 text-left animate-fadeIn text-[#171A17]">
        {/* WORKOUT HEADER */}
        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-neutral-200 shadow-sm relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                {t('workoutPlan.badge') || 'Fitwise Training Blueprint'}
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-[#171A17] tracking-tight">
                {name}'s <span className="text-[#16A34A]">{t('workoutPlan.title') || 'Workout Plan'}</span>
              </h1>

              <p className="text-xs sm:text-sm text-neutral-600 max-w-xl leading-relaxed">
                {t('workoutPlan.subtitle') || 'Custom 7-day training schedule designed for your goal, available equipment, and fitness level.'}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              <Button
                variant="secondary"
                size="md"
                onClick={handlePrint}
                className="flex items-center gap-2 text-xs font-bold"
              >
                {t('workoutPlan.printButton') || '📄 Print / PDF'}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={onReset}
                className="flex items-center gap-2 text-xs font-bold"
              >
                {t('workoutPlan.newWorkout') || '↺ New Plan'}
              </Button>
            </div>
          </div>

          {/* Key Metrics Chips */}
          <div className="mt-6 pt-6 border-t border-neutral-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <p className="text-[10px] uppercase font-bold text-neutral-500">{t('workoutPlan.goal') || 'Goal'}</p>
              <p className="text-sm font-bold text-[#171A17] mt-0.5">{effectiveGoal}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <p className="text-[10px] uppercase font-bold text-neutral-500">{t('workoutPlan.experience') || 'Level'}</p>
              <p className="text-sm font-bold text-[#16A34A] mt-0.5">{experienceLevel || 'Beginner'}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <p className="text-[10px] uppercase font-bold text-neutral-500">{t('workoutPlan.frequency') || 'Schedule'}</p>
              <p className="text-sm font-bold text-[#171A17] mt-0.5">{daysPerWeek ? `${daysPerWeek} Days/Wk` : '4 Days/Wk'}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
              <p className="text-[10px] uppercase font-bold text-neutral-500">{t('workoutPlan.duration') || 'Duration'}</p>
              <p className="text-sm font-bold text-[#16A34A] mt-0.5">{durationMins ? `${durationMins} Mins` : '45 Mins'}</p>
            </div>
          </div>
        </section>

        {/* AUTOMATIC LEAD EMAIL DELIVERY NOTICE */}
        {customerData?.emailDelivery?.sent ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#16A34A] text-white flex items-center justify-center font-black text-base shrink-0 shadow-sm">
                ✓
              </div>
              <div>
                <span className="text-[#171A17] font-bold block">
                  Lead Notification Sent to Gym via Email
                </span>
                <span className="text-neutral-600 block text-[11px] mt-0.5">
                  Customer contact details were dispatched to the gym desk ({customerData.emailDelivery.recipient || gymConfig.email}).
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-[#16A34A] font-extrabold text-[11px] border border-emerald-200 shrink-0 self-start sm:self-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
              <span>Email Delivered</span>
            </div>
          </div>
        ) : customerData?.emailDelivery ? (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-base shrink-0 shadow-sm">
                !
              </div>
              <div>
                <span className="text-[#171A17] font-bold block">
                  Routine Ready — Lead Notification Notice
                </span>
                <span className="text-neutral-600 block text-[11px] mt-0.5">
                  Your personalized workout routine is ready below! Lead email dispatch to the gym is pending configuration.
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-100 text-amber-800 font-extrabold text-[11px] border border-amber-200 shrink-0 self-start sm:self-auto">
              <span>Delivery Pending</span>
            </div>
          </div>
        ) : null}

        {/* PHYSICAL SAFETY & INJURY NOTICE */}
        {injuries && injuries !== 'None' && injuries !== 'none' && injuries !== 'કોઈ નહીં' && injuries !== 'कोई नहीं' && (
          <section className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-950 text-sm">
              <span>⚠️</span>
              <span>{t('workoutPlan.injuryNoticeTitle') || 'Injury & Limitation Awareness'}</span>
            </div>
            <p className="leading-relaxed">
              {t('workoutPlan.injuryNoticeDesc') || 'This routine has been structured around your reported limitations:'}{' '}
              <strong className="text-amber-950 font-bold underline">{injuries}</strong>. {t('workoutPlan.injuryAdvice') || 'Listen to your body and discontinue any exercise causing discomfort.'}
            </p>
          </section>
        )}

        {/* 7-DAY WORKOUT SCHEDULE & DRILLDOWN */}
        {hasGeneratedPlan ? (
          <section aria-label="7-Day Training Schedule" className="space-y-6">
            {/* View Mode Toggle and Day Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-[#171A17] tracking-tight">
                {t('workoutPlan.routineHeader') || '7-Day Training Schedule'}
              </h2>

              {/* Day Selection Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                {plan.days.map((d, idx) => {
                  const isRest = d.is_rest_day || d.rest_day || false;
                  const isActive = activeDayIndex === idx;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveDayIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#16A34A] text-white shadow-xs'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-[#171A17]'
                      }`}
                    >
                      <span>Day {d.day || idx + 1}</span>
                      {isRest && <span className="ml-1 text-[10px] opacity-80">(Rest)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Day Workout Card */}
            {(() => {
              const day = plan.days[activeDayIndex] || plan.days[0];
              const dayNum = day.day || activeDayIndex + 1;
              const isRest = day.is_rest_day || day.rest_day || false;
              const dayLabel = day.day_name || defaultDays[dayNum - 1] || `Day ${dayNum}`;

              return (
                <div className="p-6 sm:p-8 rounded-3xl bg-white border border-neutral-200 shadow-sm space-y-6">
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#16A34A] text-xs font-bold">
                          Day {dayNum} of 7
                        </span>
                        <span className="text-xs text-neutral-500">•</span>
                        <span className="text-xs font-semibold text-neutral-600">{dayLabel}</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-[#171A17]">
                        {day.focus || (isRest ? 'Rest & Recovery' : 'Workout Session')}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isRest ? (
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                          😴 Active Recovery
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#16A34A] text-xs font-bold border border-emerald-200">
                          ⏱️ ~{durationMins || 45} Minutes
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Rest Day Content */}
                  {isRest ? (
                    <div className="py-8 px-6 rounded-2xl bg-blue-50/50 border border-blue-100 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl mx-auto">
                        🧘
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h4 className="text-base font-bold text-blue-950">
                          {t('workoutPlan.restTitle') || 'Rest & Recovery Day'}
                        </h4>
                        <p className="text-xs text-blue-800 leading-relaxed">
                          {day.recovery_tip || day.rest_instructions || 'Take today to let your muscle fibers repair, hydrate thoroughly, and get 7-9 hours of restful sleep.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* Exercise Routine List */
                    <div className="space-y-6">
                      {/* Warm-up Note */}
                      {day.warmup && (
                        <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-start gap-3 text-xs">
                          <span className="text-base leading-none">🔥</span>
                          <div>
                            <span className="font-bold text-[#171A17] block">{t('workoutPlan.warmup') || 'Warm-up Routine:'}</span>
                            <span className="text-neutral-600 mt-0.5 block">{day.warmup}</span>
                          </div>
                        </div>
                      )}

                      {/* Exercises Grid */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                          {t('workoutPlan.exercisesTitle') || 'Exercises & Sets'}
                        </h4>

                        <div className="grid grid-cols-1 gap-3">
                          {day.exercises?.map((ex, exIdx) => (
                            <div
                              key={exIdx}
                              className="p-4 rounded-2xl bg-neutral-50 hover:bg-white border border-neutral-200 hover:border-emerald-300 transition-all shadow-2xs space-y-2"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-[#16A34A] flex items-center justify-center font-bold text-xs shrink-0">
                                    {exIdx + 1}
                                  </div>
                                  <h5 className="text-sm sm:text-base font-bold text-[#171A17]">
                                    {ex.name || `Exercise ${exIdx + 1}`}
                                  </h5>
                                </div>

                                <div className="flex items-center gap-2 self-start sm:self-auto">
                                  <span className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-xs font-bold text-[#171A17]">
                                    {ex.sets || 3} Sets × {ex.reps || '10-12'}
                                  </span>
                                  {ex.rest_seconds && (
                                    <span className="px-2 py-1 rounded-lg bg-neutral-100 text-[11px] font-semibold text-neutral-600">
                                      ⏱️ {ex.rest_seconds}s rest
                                    </span>
                                  )}
                                </div>
                              </div>

                              {(ex.notes || ex.coaching_cues) && (
                                <p className="text-xs text-neutral-600 pl-10 leading-relaxed">
                                  <span className="font-semibold text-neutral-700">{t('workoutPlan.cues') || 'Form Cue:'}</span>{' '}
                                  {ex.notes || ex.coaching_cues}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Cooldown Note */}
                      {day.cooldown && (
                        <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex items-start gap-3 text-xs">
                          <span className="text-base leading-none">🧊</span>
                          <div>
                            <span className="font-bold text-[#16A34A] block">{t('workoutPlan.cooldown') || 'Cool-down & Stretch:'}</span>
                            <span className="text-neutral-600 mt-0.5 block">{day.cooldown}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Target Muscle / Equipment Summary */}
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div>
                <span className="font-semibold text-[#171A17]">{t('workoutPlan.availableEquipment') || 'Equipment Used:'}</span>{' '}
                <span>{equipment || 'Full Gym'}</span>
              </div>
              <div>
                <span className="font-semibold text-[#171A17]">{t('workoutPlan.sessionLocation') || 'Workout Location:'}</span>{' '}
                <span>{workoutLocation || 'Gym'}</span>
              </div>
            </div>
          </section>
        ) : (
          <div className="p-8 text-center rounded-3xl bg-neutral-50 border border-neutral-200 text-neutral-500">
            {t('workoutPlan.noData') || 'No workout data generated.'}
          </div>
        )}

        {/* GYM SAFETY DISCLAIMER */}
        <section className="p-6 rounded-2xl bg-neutral-50 border border-neutral-200 text-center space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            🛡️ {t('workoutPlan.safetyTitle') || 'Fitness Safety Disclaimer'}
          </h4>
          <p className="text-xs text-neutral-500 max-w-2xl mx-auto leading-relaxed">
            {t('workoutPlan.safetyNotice') || 'Always warm up properly and consult a fitness coach or doctor before starting high intensity exercise.'}
          </p>
        </section>

        {/* Bottom Actions Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            size="lg"
            variant="primary"
            onClick={() => window.print()}
            className="px-8 py-3.5 flex items-center gap-2"
          >
            <span>📄</span>
            <span>{t('workoutPlan.printButton') || 'Print / Save PDF'}</span>
          </Button>

          <Button size="lg" variant="secondary" onClick={onReset} className="px-8 py-3.5">
            {t('workoutPlan.newWorkout') || 'Create Another Routine'}
          </Button>
        </div>
      </div>
    </>
  );
}
