import { useLanguage } from '../context/LanguageContext';
import Button from '../components/Button';

export default function Home({ onStartForm }) {
  const { t } = useLanguage();

  const benefits = [
    {
      icon: '🎯',
      title: t('home.benefit1Title') || 'Tailored to Your Body & Goals',
      description: t('home.benefit1Desc') || 'AI-calibrated nutrition and workout splits specifically structured for your metabolic stats.',
    },
    {
      icon: '🥗',
      title: t('home.benefit2Title') || 'Real Food & Smart Macros',
      description: t('home.benefit2Desc') || 'Enjoy everyday food items organized into 5 balanced daily meals with full nutrient totals.',
    },
    {
      icon: '🛡️',
      title: t('home.benefit3Title') || 'Safe & Injury-Aware',
      description: t('home.benefit3Desc') || 'Personalized training modifications and allergy filtering keep you training safely.',
    },
    {
      icon: '⚡',
      title: t('home.benefit4Title') || 'Direct Gym Delivery',
      description: t('home.benefit4Desc') || 'Instant dispatch directly to gym email with attached PDF blueprints.',
    },
  ];

  return (
    <div className="space-y-20 py-6 sm:py-12 text-[#171A17]">
      {/* HERO SECTION */}
      <section className="relative text-center max-w-4xl mx-auto px-4 space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-bold uppercase tracking-wider">
          <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
          {t('home.heroBadge') || 'Fitwise AI Platform'}
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#171A17] tracking-tight leading-[1.08]">
          {t('home.heroTitlePart1') || 'Personalized Gym Plans'}{' '}
          <span className="text-[#16A34A]">
            {t('home.heroTitleHighlight') || 'Powered by AI'}
          </span>{' '}
          {t('home.heroTitlePart2')}
        </h1>

        <p className="text-base sm:text-xl text-neutral-600 max-w-2xl mx-auto leading-relaxed">
          {t('home.heroSubtitle') || 'Create high-precision 7-day workout routines and custom meal blueprints in seconds.'}
        </p>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            size="lg"
            onClick={onStartForm}
            className="w-full sm:w-auto text-base font-extrabold px-8 py-4 uppercase tracking-wider"
          >
            {t('home.ctaButton') || 'Start Planning Now'}
          </Button>
          <a
            href="#how-it-works"
            className="w-full sm:w-auto text-sm font-semibold text-neutral-600 hover:text-[#171A17] px-6 py-3.5 rounded-xl border border-neutral-200 hover:border-neutral-300 transition-colors text-center"
          >
            {t('home.howItWorks') || 'How It Works'}
          </a>
        </div>

        {/* Quick Highlights */}
        <div className="pt-8 grid grid-cols-3 gap-2 sm:gap-6 border-t border-neutral-200 max-w-2xl mx-auto text-center">
          <div>
            <p className="text-xl sm:text-2xl font-black text-[#171A17]">{t('home.stat1Num') || '7 Days'}</p>
            <p className="text-[11px] sm:text-xs text-neutral-500 font-medium">{t('home.stat1Label') || 'Custom Schedules'}</p>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-black text-[#16A34A]">{t('home.stat2Num') || '100% Free'}</p>
            <p className="text-[11px] sm:text-xs text-neutral-500 font-medium">{t('home.stat2Label') || 'Instant Access'}</p>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-black text-[#171A17]">{t('home.stat3Num') || 'Email'}</p>
            <p className="text-[11px] sm:text-xs text-neutral-500 font-medium">{t('home.stat3Label') || 'Lead Delivery'}</p>
          </div>
        </div>
      </section>

      {/* VALUE PROPOSITION GRID */}
      <section id="how-it-works" className="max-w-5xl mx-auto px-4 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171A17] tracking-tight">
            {t('home.sectionTitle') || 'Why Use Fitwise?'}
          </h2>
          <p className="text-sm text-neutral-600 max-w-xl mx-auto">
            {t('home.sectionSubtitle') || 'Everything you need to reach your fitness potential without complex apps.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {benefits.map((item, index) => (
            <div
              key={index}
              className="p-6 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-300 transition-all hover:-translate-y-0.5 group shadow-xs text-left"
            >
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform inline-block">
                {item.icon}
              </div>
              <h3 className="text-lg font-bold text-[#171A17] mb-2">
                {item.title}
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl bg-emerald-50 border border-emerald-200 p-8 sm:p-12 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-black text-[#171A17] tracking-tight">
              {t('home.bottomCtaTitle') || 'Ready for Your Personalized Plan?'}
            </h3>
            <p className="text-sm text-neutral-600">
              {t('home.bottomCtaDesc') || 'Enter your preferences in 2 minutes and get your complete workout and diet routine.'}
            </p>
          </div>

          <Button
            size="lg"
            onClick={onStartForm}
            className="w-full sm:w-auto font-black px-8 py-4 whitespace-nowrap uppercase tracking-wider"
          >
            {t('home.bottomCtaBtn') || 'Get Started Free'}
          </Button>
        </div>
      </section>
    </div>
  );
}
