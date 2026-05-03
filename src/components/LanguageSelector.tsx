/**
 * LanguageSelector Component
 * Toggle between English and Vietnamese
 */

import { useLanguage } from '../i18n';

export function LanguageSelector() {
    const { lang, t, setLanguage } = useLanguage();

    return (
        <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 font-mono">{t.language}:</span>
            <div className="flex rounded-lg overflow-hidden border border-white/10">
                <button
                    onClick={() => setLanguage('en')}
                    className={`px-2 py-1 text-[10px] font-mono transition-all ${lang === 'en'
                        ? 'bg-accent-warm text-sanctuary'
                        : 'bg-sanctuary-light/50 text-gray-400 hover:text-gray-200'
                        }`}
                >
                    EN
                </button>
                <button
                    onClick={() => setLanguage('vi')}
                    className={`px-2 py-1 text-[10px] font-mono transition-all ${lang === 'vi'
                        ? 'bg-accent-warm text-sanctuary'
                        : 'bg-sanctuary-light/50 text-gray-400 hover:text-gray-200'
                        }`}
                >
                    VI
                </button>
            </div>
        </div>
    );
}

export default LanguageSelector;
