import i18n from 'i18next';
import HttpBackend from 'i18next-http-backend';
import { initReactI18next } from 'react-i18next';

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

void i18n
  .use(HttpBackend)
  .use(initReactI18next)
  .init({
    lng: initialLang,
    fallbackLng: 'en',
    supportedLngs: ['en', 'kn', 'hi'],
    ns: ['common'],
    defaultNS: 'common',
    backend: {
      loadPath: `${import.meta.env.BASE_URL}locales/{{lng}}/{{ns}}.json?v=${typeof __BUILD_STAMP__ !== 'undefined' ? __BUILD_STAMP__ : 'dev'}`,
    },
    interpolation: {
      // React already escapes output; keep false to avoid double-escaping
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

export default i18n;
