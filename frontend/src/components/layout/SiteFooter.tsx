import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../common/BrandMark';
import { OFFICIAL_PORTALS } from '../../lib/catalog';

export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="border-t-4 border-gold-600 bg-navy-950 text-ivory-200">
      <div className="civic-container py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Mission Column */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex items-center gap-3">
              <BrandMark className="h-10 w-10 shrink-0" />
              <div>
                <div className="font-serif text-lg font-bold text-white">
                  {t('brand.name')}
                </div>
                <div className="text-xs text-gold-200">{t('brand.nativeTag')}</div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-ivory-300">
              {t('footer.mission')}
            </p>
          </div>

          {/* Navigation Column */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gold-200">
              {t('footer.quickLinks')}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white hover:underline">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/rights" className="hover:text-white hover:underline">
                  {t('nav.rights')}
                </Link>
              </li>
              <li>
                <Link to="/legal-aid" className="hover:text-white hover:underline">
                  {t('nav.legalAid')}
                </Link>
              </li>
              <li>
                <Link to="/navigator" className="hover:text-white hover:underline">
                  {t('nav.navigator')}
                </Link>
              </li>
              <li>
                <Link to="/assistant" className="hover:text-white hover:underline">
                  {t('nav.assistant')}
                </Link>
              </li>
              <li>
                <Link to="/vault" className="hover:text-white hover:underline">
                  {t('nav.vault')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Portals Column */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gold-200">
              {t('footer.officialPortals')}
            </h2>
            <ul className="space-y-2 text-sm">
              {OFFICIAL_PORTALS.map((portal) => (
                <li key={portal.url}>
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-white hover:underline"
                  >
                    <span>{portal.label}</span>
                    <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Disclaimer & Privacy Column */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gold-200">
              {t('footer.legalNoticeTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-ivory-300">
              {t('footer.legalNoticeText')}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              <Link to="/privacy" className="text-gold-200 hover:text-white hover:underline">
                Privacy Policy
              </Link>
              <Link to="/disclaimer" className="text-gold-200 hover:text-white hover:underline">
                Legal Disclaimer
              </Link>
              <Link to="/admin" className="text-gold-200 hover:text-white hover:underline">
                Admin Console
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-navy-800 pt-6 text-xs text-ivory-300 sm:flex-row sm:items-center">
          <p>{t('footer.copyright')}</p>
          <p>{t('footer.updated')}</p>
        </div>
      </div>
    </footer>
  );
}
