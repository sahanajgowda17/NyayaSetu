import { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  SUPPORTED_LANGUAGES,
  setPortalLanguage,
  type SupportedLang,
} from '../../lib/i18n';

type FontScale = 'sm' | 'md' | 'lg';
const SCALE_KEY = 'nyayasetu_font_scale';

function getInitialScale(): FontScale {
  try {
    const saved = window.localStorage.getItem(SCALE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
  } catch {
    // Ignore restricted storage
  }
  return 'md';
}

export function UtilityBar() {
  const { t, i18n } = useTranslation();
  const [fontScale, setFontScale] = useState<FontScale>(getInitialScale);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    try {
      window.localStorage.setItem(SCALE_KEY, fontScale);
    } catch {
      // Ignore restricted storage
    }
  }, [fontScale]);

  const activeLang = (i18n.resolvedLanguage ?? 'en') as SupportedLang;

  return (
    <div className="bg-navy-950 text-ivory-100">
      <div className="tricolor-rule" aria-hidden="true" />
      <div className="civic-container flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
        <p className="font-medium tracking-wide text-ivory-200">
          {t('utility.initiative')}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          {/* Font scaling control (GIGW 3.0 accessibility convention) */}
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label={t('utility.textSize')}
          >
            {(
              [
                { key: 'sm', label: 'A-' },
                { key: 'md', label: 'A' },
                { key: 'lg', label: 'A+' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFontScale(opt.key)}
                aria-pressed={fontScale === opt.key}
                className={`rounded px-1.5 py-0.5 text-xs font-semibold transition-colors ${
                  fontScale === opt.key
                    ? 'bg-gold-600 text-white'
                    : 'text-ivory-200 hover:bg-navy-800 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="h-3.5 w-px bg-navy-700" aria-hidden="true" />

          {/* Language Switcher */}
          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label={t('utility.language')}
          >
            <Globe className="h-3.5 w-3.5 text-gold-200" aria-hidden="true" />
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isActive = activeLang === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  lang={lang.code}
                  onClick={() => setPortalLanguage(lang.code)}
                  aria-pressed={isActive}
                  className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-navy-950 font-semibold'
                      : 'text-ivory-200 hover:bg-navy-800 hover:text-white'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
