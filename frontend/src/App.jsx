import { useState } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DietPlan from './pages/DietPlan';
import DietForm from './components/DietForm';
import WorkoutPlan from './pages/WorkoutPlan';
import WorkoutForm from './components/WorkoutForm';
import LoadingScreen from './components/LoadingScreen';
import { gymConfig } from './config/gymConfig';
import { BACKEND_URL } from './config/api';

function AppContent() {
  const { language, t } = useLanguage();

  const [activeTab, setActiveTab] = useState('diet'); // 'diet' | 'workout'
  const [currentPage, setCurrentPage] = useState('form'); // 'form' | 'diet_plan' | 'workout_plan'
  const [dietPlanData, setDietPlanData] = useState(null);
  const [workoutPlanData, setWorkoutPlanData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState(null);

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setServerError(null);
    setCurrentPage('form');
  };

  const handleDietFormSubmit = async (formData) => {
    setIsLoading(true);
    setServerError(null);

    // Instantly dispatch lead notification email to gym inbox in parallel (zero wait)
    fetch(`${BACKEND_URL}/api/notify-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        email: formData.email,
        phone: formData.phone || formData.mobile
      })
    }).catch((err) => console.warn('Instant lead dispatch notice:', err));

    try {
      const payload = {
        ...formData,
        language,
      };

      const response = await fetch(`${BACKEND_URL}/api/generate-diet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || t('common.somethingWentWrong') || 'Failed to generate diet plan.');
      }

      setDietPlanData({
        ...data.customer,
        nutrition: data.nutrition,
        plan: data.plan,
        aiStatus: data.aiStatus,
        aiNotice: data.aiNotice,
        emailDelivery: data.emailDelivery,
        planLanguage: data.language || language,
      });
      setCurrentPage('diet_plan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Diet API Error:', err);
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        setServerError(t('common.serverErrorDefault') || 'Backend server connection error. Please ensure the backend is running.');
      } else {
        setServerError(err.message || t('common.somethingWentWrong') || 'Server error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleWorkoutFormSubmit = async (formData) => {
    setIsLoading(true);
    setServerError(null);

    // Instantly dispatch lead notification email to gym inbox in parallel (zero wait)
    fetch(`${BACKEND_URL}/api/notify-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        email: formData.email,
        phone: formData.phone || formData.mobile
      })
    }).catch((err) => console.warn('Instant lead dispatch notice:', err));

    try {
      const payload = {
        ...formData,
        language,
      };

      const response = await fetch(`${BACKEND_URL}/api/generate-workout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || t('common.somethingWentWrong') || 'Failed to generate workout routine.');
      }

      setWorkoutPlanData({
        ...data.customer,
        ...data.workout,
        plan: data.plan,
        aiStatus: data.aiStatus,
        aiNotice: data.aiNotice,
        emailDelivery: data.emailDelivery,
        planLanguage: data.language || language,
      });
      setCurrentPage('workout_plan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Workout API Error:', err);
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        setServerError(t('common.serverErrorDefault') || 'Backend server connection error. Please ensure the backend is running.');
      } else {
        setServerError(err.message || t('common.somethingWentWrong') || 'Server error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setServerError(null);
    setCurrentPage('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPlanView = currentPage === 'diet_plan' || currentPage === 'workout_plan';

  return (
    <div className="min-h-screen bg-white text-[#171A17] flex flex-col selection:bg-emerald-600 selection:text-white">
      {/* Gym Top Navigation */}
      <Navbar
        onReset={handleReset}
        isPlanView={isPlanView}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-10 space-y-8">
        {isLoading ? (
          <LoadingScreen type={activeTab} />
        ) : currentPage === 'form' ? (
          <div className="space-y-8 max-w-3xl mx-auto">
            {/* Top Tab Switcher: [ Diet Plan ] [ Workout Plan ] */}
            <div className="flex items-center justify-center">
              <div className="inline-flex p-1.5 rounded-2xl bg-neutral-100 border border-neutral-200 shadow-sm">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('diet')}
                  className={`flex items-center gap-2 px-5 sm:px-7 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    activeTab === 'diet'
                      ? 'bg-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                      : 'text-neutral-600 hover:text-[#171A17]'
                  }`}
                >
                  <span>🥗</span>
                  <span>{t('tabs.dietTab') || 'Diet Plan'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabSwitch('workout')}
                  className={`flex items-center gap-2 px-5 sm:px-7 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    activeTab === 'workout'
                      ? 'bg-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                      : 'text-neutral-600 hover:text-[#171A17]'
                  }`}
                >
                  <span>🏋️</span>
                  <span>{t('tabs.workoutTab') || 'Workout Plan'}</span>
                </button>
              </div>
            </div>

            {/* Diet Plan Intake View */}
            {activeTab === 'diet' ? (
              <div className="space-y-8">
                {/* Diet Hero Header */}
                <section className="text-center space-y-4 max-w-2xl mx-auto">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-bold uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                    {t('hero.badge') || 'Fitwise AI Nutrition'}
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-black text-[#171A17] tracking-tight leading-tight">
                    {t('hero.titlePart1') || 'Get Your Personalized'}{' '}
                    <span className="text-[#16A34A]">
                      {t('hero.titleHighlight') || 'Diet Plan'}
                    </span>{' '}
                    {t('hero.titlePart2') && <span>{t('hero.titlePart2')}</span>}
                  </h1>

                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl mx-auto">
                    {t('hero.subtitle') || "Tell us about your body, goals, and food preferences. We'll create a nutrition plan designed around you."}
                  </p>

                  <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-4 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600">
                    <span className="text-[#16A34A] font-bold">{t('hero.chipTime') || '⏱️ Takes ~2 minutes'}</span>
                    <span className="hidden sm:inline text-neutral-300">•</span>
                    <span>{t('hero.chipMacros') || '🎯 Goal-Specific Macros'}</span>
                    <span className="hidden sm:inline text-neutral-300">•</span>
                    <span>{t('hero.chipSafety') || '🛡️ 100% Allergy-Safe'}</span>
                  </div>
                </section>

                <DietForm
                  onSubmit={handleDietFormSubmit}
                  isLoading={isLoading}
                  serverError={serverError}
                />
              </div>
            ) : (
              /* Workout Plan Intake View */
              <div className="space-y-8">
                {/* Workout Hero Header */}
                <section className="text-center space-y-4 max-w-2xl mx-auto">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-bold uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                    {t('workoutHero.badge') || 'Fitwise AI Training'}
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-black text-[#171A17] tracking-tight leading-tight">
                    {t('workoutHero.titlePart1') || 'Get Your Personalized'}{' '}
                    <span className="text-[#16A34A]">
                      {t('workoutHero.titleHighlight') || 'Workout Routine'}
                    </span>{' '}
                    {t('workoutHero.titlePart2') && <span>{t('workoutHero.titlePart2')}</span>}
                  </h1>

                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl mx-auto">
                    {t('workoutHero.subtitle') || 'Custom 7-day training schedule designed for your goal, available equipment, and fitness level.'}
                  </p>

                  <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-4 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600">
                    <span className="text-[#16A34A] font-bold">{t('workoutHero.chipTime') || '⏱️ Takes ~2 minutes'}</span>
                    <span className="hidden sm:inline text-neutral-300">•</span>
                    <span>{t('workoutHero.chipSplit') || '🎯 Smart Rest Days'}</span>
                    <span className="hidden sm:inline text-neutral-300">•</span>
                    <span>{t('workoutHero.chipSafety') || '🛡️ Injury-Aware Routine'}</span>
                  </div>
                </section>

                <WorkoutForm
                  onSubmit={handleWorkoutFormSubmit}
                  isLoading={isLoading}
                  serverError={serverError}
                />
              </div>
            )}
          </div>
        ) : currentPage === 'diet_plan' ? (
          <DietPlan
            customerData={dietPlanData}
            onReset={handleReset}
          />
        ) : (
          <WorkoutPlan
            customerData={workoutPlanData}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Gym Footer */}
      <Footer gymConfig={gymConfig} />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
