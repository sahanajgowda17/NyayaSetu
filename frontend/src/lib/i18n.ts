import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from '../locales/en/common.json';
import knCommon from '../locales/kn/common.json';
import hiCommon from '../locales/hi/common.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
] as const;

export type SupportedLang = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const STORAGE_KEY = 'nyayasetu_lang';

function getInitialLanguage(): SupportedLang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'kn' || saved === 'hi') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
  return 'en';
}

export function setPortalLanguage(lang: SupportedLang): void {
  void i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}

const initialLang = getInitialLanguage();
document.documentElement.lang = initialLang;

/**
 * Bundled synchronously into the Vite app so raw translation keys (like
 * "rightsPage.title") can NEVER flash or get stuck from stale HTTP caches.
 */
void i18n.use(initReactI18next).init({
  lng: initialLang,
  fallbackLng: 'en',
  supportedLngs: ['en', 'kn', 'hi'],
  ns: ['common'],
  defaultNS: 'common',
  resources: {
    en: { common: enCommon },
    kn: { common: knCommon },
    hi: { common: hiCommon },
  },
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
