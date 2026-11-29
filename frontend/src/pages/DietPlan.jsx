import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { gymConfig } from '../config/gymConfig';
import Button from '../components/Button';
import PlanHeader from '../components/DietPlan/PlanHeader';
import NutritionSummary from '../components/DietPlan/NutritionSummary';
import DayNavigation from '../components/DietPlan/DayNavigation';
import MealCard from '../components/DietPlan/MealCard';
import DailyTotalCard from '../components/DietPlan/DailyTotalCard';
import PlanDisclaimer from '../components/DietPlan/PlanDisclaimer';
import PrintPlanView from '../components/DietPlan/PrintPlanView';
import GroceryList from '../components/GroceryList/GroceryList';

export default function DietPlan({ customerData, onReset }) {
  const { t } = useLanguage();
  const [activeView, setActiveView] = useState('plan'); // 'plan' | 'grocery'
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'full'

  if (!customerData) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-neutral-500">{t('plan.noData') || 'No plan data found.'}</p>
        <Button onClick={onReset}>{t('plan.createPlan') || 'Create a Plan'}</Button>
      </div>
    );
  }

  const {
    name,
    age,
    gender,
    height,
    weight,
    goal,
    activityLevel,
    foodPreference,
    favoriteFoods,
    allergies,
    email,
    phone,
    nutrition,
    plan,
    planLanguage,
  } = customerData;

  const defaultDays = t('plan.daysList') || [
    'Monday (Day 1)',
    'Tuesday (Day 2)',
    'Wednesday (Day 3)',
    'Thursday (Day 4)',
    'Friday (Day 5)',
    'Saturday (Day 6)',
    'Sunday (Day 7)',
  ];

  const hasGeneratedPlan = Boolean(plan && Array.isArray(plan.days) && plan.days.length === 7);

  // If viewing the consolidated Grocery List
  if (activeView === 'grocery') {
    return (
      <GroceryList
        customerData={customerData}
        onBackToPlan={() => {
          setActiveView('plan');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DEDICATED PRINT-FRIENDLY PDF VIEW (Hidden on screen, active on print) */}
      {/* ========================================================================= */}
      <PrintPlanView customerData={customerData} gymConfig={gymConfig} />

      {/* ========================================================================= */}
      {/* 2. INTERACTIVE SCREEN VIEW (Active on screen, hidden on print) */}
      {/* ========================================================================= */}
      <div className="screen-plan-view print:hidden max-w-4xl mx-auto py-4 sm:py-8 px-3 sm:px-4 space-y-8 animate-fadeIn text-[#171A17]">
        {/* PLAN HEADER WITH DOWNLOAD / PRINT PDF & GROCERY LIST ACTIONS */}
        <PlanHeader
          name={name}
          goal={goal}
          hasGeneratedPlan={hasGeneratedPlan}
          planLanguage={planLanguage}
          onReset={onReset}
          onOpenGroceryList={() => {
            setActiveView('grocery');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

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
                  Plan Ready — Lead Notification Notice
                </span>
                <span className="text-neutral-600 block text-[11px] mt-0.5">
                  Your personalized diet blueprint is ready below! Lead email dispatch to the gym is pending configuration.
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-100 text-amber-800 font-extrabold text-[11px] border border-amber-200 shrink-0 self-start sm:self-auto">
              <span>Delivery Pending</span>
            </div>
          </div>
        ) : null}

        {/* AUTHORITATIVE NUTRITION SUMMARY */}
        {nutrition && (
          <NutritionSummary
            nutrition={nutrition}
            goal={goal}
            activityLevel={activityLevel}
          />
        )}

        {/* 7-DAY MEAL SCHEDULE & MEAL CARDS & DAILY TOTALS */}
        {hasGeneratedPlan ? (
          <section aria-label="7-Day Meal Schedule" className="space-y-6 text-left">
            {/* Day Navigation Tabs & View Mode Switcher */}
            <DayNavigation
              days={plan.days}
              activeDayIndex={activeDayIndex}
              onSelectDay={setActiveDayIndex}
              viewMode={viewMode}
              onToggleViewMode={setViewMode}
            />

            {/* Days Container */}
            <div className="space-y-8">
              {(viewMode === 'daily'
                ? [plan.days[activeDayIndex] || plan.days[0]]
                : plan.days
              ).map((dayObj, dayIdx) => {
                const currentDayNum = dayObj.day || (viewMode === 'daily' ? activeDayIndex + 1 : dayIdx + 1);
                const dayLabel = dayObj.day_name || defaultDays[currentDayNum - 1] || `${t('plan.dayPrefix')} ${currentDayNum}`;
                const totals = dayObj.daily_totals || {};

                return (
                  <div
                    key={currentDayNum}
                    className="p-5 sm:p-7 rounded-3xl bg-white border border-neutral-200 shadow-sm space-y-6"
                  >
                    {/* Day Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#16A34A] font-black text-base">
                          {currentDayNum}
                        </div>
                        <div>
                          <h3 className="text-lg sm:text-xl font-bold text-[#171A17]">{dayLabel}</h3>
                          <p className="text-xs text-neutral-500">{t('plan.daySubtext')}</p>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 text-xs font-semibold text-neutral-600 self-start sm:self-auto">
                        <span>{t('plan.dayMealsCount', { count: dayObj.meals?.length || 5 })}</span>
                      </div>
                    </div>

                    {/* 5 Meal Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {dayObj.meals?.map((meal, mIdx) => (
                        <MealCard
                          key={`${currentDayNum}-${meal.type || mIdx}`}
                          meal={meal}
                          index={mIdx}
                        />
                      ))}
                    </div>

                    {/* Daily Total Summary Card */}
                    <DailyTotalCard
                      totals={totals}
                      targetNutrition={nutrition}
                      dayNumber={currentDayNum}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          /* Fallback Notice when GEMINI_API_KEY is not configured */
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-neutral-200 text-left space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
              <div>
                <div className="inline-block text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
                  {t('plan.apiKeyNotice.badge')}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#171A17]">
                  {t('plan.apiKeyNotice.title')}
                </h3>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold self-start sm:self-auto">
                {t('plan.apiKeyNotice.status')}
              </div>
            </div>

            <div className="py-8 px-6 rounded-2xl bg-neutral-50 border border-dashed border-neutral-300 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-xl mx-auto shadow-xs">
                🤖
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h4 className="text-base sm:text-lg font-bold text-[#171A17]">
                  {t('plan.apiKeyNotice.desc')}
                </h4>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Your daily targets of <strong className="text-[#16A34A]">{nutrition?.targetCalories?.toLocaleString()} kcal</strong> ({nutrition?.proteinG}g Protein, {nutrition?.carbsG}g Carbs, {nutrition?.fatG}g Fat) have been calculated.
                </p>
                <div className="p-3 rounded-xl bg-white border border-neutral-200 text-xs text-left text-neutral-700 font-mono">
                  <code>GEMINI_API_KEY=your_key_here</code> in <code>backend/.env</code>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CUSTOMER PROFILE SUMMARY CARDS */}
        <section aria-label="Customer Profile Summary" className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-white border border-neutral-200 text-left shadow-xs">
              <p className="text-xs uppercase font-bold tracking-wider text-neutral-500">{t('plan.memberCardTitle')}</p>
              <p className="text-base sm:text-lg font-black text-[#171A17] mt-1 truncate">{name}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{gender}, {age} {t('form.ageUnit')}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 text-left shadow-xs">
              <p className="text-xs uppercase font-bold tracking-wider text-neutral-500">{t('plan.goalCardTitle')}</p>
              <p className="text-base sm:text-lg font-black text-[#16A34A] mt-1 truncate">{goal}</p>
              <p className="text-xs text-neutral-500 mt-0.5 truncate">{activityLevel}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 text-left shadow-xs">
              <p className="text-xs uppercase font-bold tracking-wider text-neutral-500">{t('plan.bodyStatsTitle')}</p>
              <p className="text-base sm:text-lg font-black text-[#171A17] mt-1">{weight} {t('form.weightUnit')}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{t('plan.heightPrefix')}{height} {t('form.heightUnit')}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 text-left shadow-xs">
              <p className="text-xs uppercase font-bold tracking-wider text-neutral-500">{t('plan.dietTypeTitle')}</p>
              <p className="text-base sm:text-lg font-black text-[#171A17] mt-1 truncate">{foodPreference}</p>
              <p className="text-xs text-neutral-500 mt-0.5 truncate" title={allergies}>
                {t('plan.allergiesPrefix')}{allergies || t('plan.none')}
              </p>
            </div>
          </div>

          {/* Preferences & Contact Bar */}
          <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            <div>
              <span className="font-semibold text-[#171A17]">{t('plan.foodsUsuallyEaten')}</span>{' '}
              <span>{favoriteFoods || t('plan.noneSpecified')}</span>
            </div>
            <div>
              <span className="font-semibold text-[#171A17]">{t('plan.contactRegistered')}</span>{' '}
              <span>{email} • {phone}</span>
            </div>
          </div>
        </section>

        {/* NON-MEDICAL DISCLAIMER */}
        <PlanDisclaimer />

        {/* Bottom Actions Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            size="lg"
            variant="primary"
            onClick={() => window.print()}
            className="px-8 py-3.5 flex items-center gap-2"
          >
            <span>📄</span>
            <span>{t('plan.downloadPdf') || 'Print / Save PDF'}</span>
          </Button>

          <Button size="lg" variant="secondary" onClick={onReset} className="px-8 py-3.5">
            {t('plan.generateAnother') || 'Generate Another Plan'}
          </Button>
        </div>
      </div>
    </>
  );
}
