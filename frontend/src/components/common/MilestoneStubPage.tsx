import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MilestoneStubPageProps {
  title: string;
  phaseLabel: string;
  summary: string;
  officialUrl: string;
  officialLabel: string;
  plannedFeatures: string[];
}

export function MilestoneStubPage({
  title,
  phaseLabel,
  summary,
  officialUrl,
  officialLabel,
  plannedFeatures,
}: MilestoneStubPageProps) {
  const { t } = useTranslation();

  return (
    <section className="civic-container py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 hover:text-gold-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('stub.backHome')}</span>
        </Link>

        <div className="mt-6 rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic sm:p-8">
          <span className="inline-flex items-center rounded-sm border border-gold-200 bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700">
            {t('stub.phaseBadge')}: {phaseLabel}
          </span>

          <h1 className="mt-4 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-700">{summary}</p>

          <div className="mt-6 rounded-md border border-civic-green/25 bg-civic-green-soft p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-civic-green-text"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-civic-green-text">
                  {t('stub.disclaimerTitle')}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-civic-green-text/90">
                  {t('stub.disclaimerBody')}
                </p>
              </div>
            </div>
          </div>

          <h2 className="mt-8 text-xs font-bold uppercase tracking-widest text-ink-600">
            Scheduled Deliverables
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-700">
            {plannedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 border-t border-ivory-200 pt-5 text-sm">
            <span className="text-ink-600">{t('stub.officialLinkPrompt')} </span>
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
            >
              <span>{officialLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
