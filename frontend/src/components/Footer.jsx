import { useLanguage } from '../context/LanguageContext';
import { gymConfig as defaultGymConfig } from '../config/gymConfig';

export default function Footer({ gymConfig = defaultGymConfig }) {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-neutral-200 bg-white mt-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Medical & Nutrition Disclaimer */}
        <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs leading-relaxed text-neutral-600">
          <div className="flex items-center gap-2 font-bold text-[#171A17] mb-1">
            <span className="text-amber-600">⚠️</span>
            <span>{t('footer.disclaimerTitle') || 'Health & Nutrition Disclaimer'}</span>
          </div>
          <p>
            {t('footer.disclaimerText') || 'This diet and workout plan provides general fitness guidance and does not constitute medical advice or a clinical prescription. Consult a physician before starting any rigorous diet or workout regimen.'}
          </p>
        </div>

        {/* Bottom copyright & privacy notice */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 pt-1">
          <p>© {new Date().getFullYear()} <strong className="text-[#171A17]">{gymConfig?.gymName || gymConfig?.appName || 'Fitwise'}</strong>. Privacy-first — zero persistent customer data storage.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="hover:text-[#171A17] cursor-pointer">Privacy Policy</span>
            <span>•</span>
            <span className="hover:text-[#171A17] cursor-pointer">Terms of Service</span>
            {gymConfig?.email && (
              <>
                <span>•</span>
                <a
                  href={`mailto:${gymConfig.email}`}
                  className="hover:text-[#16A34A] text-[#16A34A] font-bold cursor-pointer transition-colors flex items-center gap-1"
                  title="Contact Gym Desk"
                >
                  <span>✉️ {gymConfig.email}</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
