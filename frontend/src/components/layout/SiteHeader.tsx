import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, PhoneCall, ShieldAlert, LogIn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../common/BrandMark';

const NAV_ITEMS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/rights', key: 'nav.rights', end: false },
  { to: '/legal-aid', key: 'nav.legalAid', end: false },
  { to: '/navigator', key: 'nav.navigator', end: false },
  { to: '/assistant', key: 'nav.assistant', end: false },
  { to: '/vault', key: 'nav.vault', end: false },
];

export function SiteHeader() {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="border-b border-ivory-300 bg-white">
      {/* Masthead */}
      <div className="civic-container flex items-center justify-between gap-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-3.5 rounded-md focus-visible:outline-gold-600"
        >
          <BrandMark className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-serif text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">
                {t('brand.name')}
              </span>
              <span className="hidden text-xs font-semibold uppercase tracking-widest text-gold-700 sm:inline">
                {t('brand.nativeTag')}
              </span>
            </div>
            <p className="text-xs font-medium text-ink-600 sm:text-sm">
              {t('brand.subtitle')}
            </p>
          </div>
        </Link>

        {/* Helpline Callouts (Desktop) */}
        <div className="hidden items-center gap-4 lg:flex">
          <div className="flex items-center gap-2.5 rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2">
            <PhoneCall className="h-4 w-4 text-navy-900" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[11px] font-medium uppercase tracking-wider text-ink-600">
                {t('brand.helplineLabel')}
              </div>
              <div className="flex items-baseline gap-2">
                <a
                  href="tel:15100"
                  className="text-base font-bold tracking-wide text-navy-900 hover:underline"
                >
                  15100
                </a>
                <span className="text-[11px] text-ink-500">
                  {t('brand.helplineSub')}
                </span>
              </div>
            </div>
          </div>

          <a
            href="tel:112"
            className="flex items-center gap-2 rounded-md border border-civic-red/20 bg-civic-red-soft px-3 py-2 text-civic-red transition-colors hover:bg-red-100"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wider">
                {t('brand.emergencyLabel')}
              </div>
              <div className="text-sm font-bold">112</div>
            </div>
          </a>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="primary-navigation-mobile"
          aria-label={mobileOpen ? t('nav.close') : t('nav.menu')}
          className="inline-flex items-center justify-center rounded-md border border-ivory-300 p-2 text-navy-900 hover:bg-ivory-100 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Primary Desktop Navigation */}
      <nav
        aria-label="Primary navigation"
        className="hidden bg-navy-900 text-white lg:block"
      >
        <div className="civic-container flex items-center justify-between">
          <ul className="flex items-center">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center border-b-[3px] px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-gold-500 bg-navy-800 text-white'
                        : 'border-transparent text-ivory-100 hover:border-gold-200/60 hover:bg-navy-800/60 hover:text-white'
                    }`
                  }
                >
                  {t(item.key)}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gold-200">
              EN · ಕನ್ನಡ · हिन्दी
            </span>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-md border border-gold-200/40 bg-gold-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-gold-700"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('authPage.navButton')}</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <nav
          id="primary-navigation-mobile"
          aria-label="Mobile navigation"
          className="border-t border-navy-800 bg-navy-900 text-white lg:hidden"
        >
          <ul className="civic-container divide-y divide-navy-800 py-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-2 py-3 text-sm font-medium ${
                      isActive
                        ? 'border-l-4 border-gold-500 pl-3 text-white'
                        : 'text-ivory-100 hover:text-white'
                    }`
                  }
                >
                  {t(item.key)}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-2 py-3 text-sm font-semibold ${
                    isActive
                      ? 'border-l-4 border-gold-500 pl-3 text-gold-200'
                      : 'text-gold-200 hover:text-white'
                  }`
                }
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{t('authPage.navButton')}</span>
              </NavLink>
            </li>
            <li className="flex items-center justify-between px-2 py-3 text-xs text-ivory-200">
              <span>{t('brand.helplineLabel')}: <strong className="text-white">15100</strong></span>
              <span>{t('brand.emergencyLabel')}: <strong className="text-red-200">112</strong></span>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
