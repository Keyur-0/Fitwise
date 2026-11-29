import { useLanguage } from '../context/LanguageContext';

export default function Navbar({ onReset, isPlanView }) {
  const { language, setLanguage, t, languages } = useLanguage();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-white/95 border-b border-neutral-200 shadow-xs">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Fitwise Brand Logo */}
        <div 
          onClick={onReset} 
          className="flex items-center gap-2.5 cursor-pointer group shrink-0"
        >
          <div className="w-8 h-8 rounded-xl bg-[#16A34A] flex items-center justify-center text-white font-black text-lg shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
            ⚡
          </div>
          <div>
            <span className="text-base sm:text-lg font-black tracking-tight text-[#171A17] block leading-none">
              FIT<span className="text-[#16A34A]">WISE</span>
            </span>
            <span className="text-[9px] sm:text-[10px] tracking-wider uppercase text-neutral-500 font-bold block mt-0.5">
              {t('nav.brandTagline') || 'AI Workout & Diet Planner'}
            </span>
          </div>
        </div>

        {/* Right Section: Language Selector + Action / Status Badge */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Selector Dropdown */}
          <div className="relative inline-flex items-center">
            <select
              id="language-selector"
              aria-label="Select Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="appearance-none cursor-pointer bg-neutral-50 hover:bg-neutral-100 text-[#171A17] text-xs sm:text-sm font-bold pl-2.5 sm:pl-3 pr-7 sm:pr-8 py-1.5 rounded-lg border border-neutral-200 hover:border-[#16A34A]/50 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20 transition-all shadow-xs"
            >
              {Object.values(languages).map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-white text-[#171A17] py-1">
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-2 sm:right-2.5 text-neutral-400">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Action Button: Reset / New Plan */}
          {isPlanView ? (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#171A17] border border-neutral-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('nav.newPlan') || '↺ New Plan'}
            </button>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse"></span>
              {t('nav.assistantBadge') || 'AI Fitness Assistant'}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
