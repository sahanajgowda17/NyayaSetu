import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Scale,
  MapPin,
  Compass,
  Bot,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Lock,
  CheckCircle2,
  FileText,
  Users,
  PhoneCall,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CORE_RIGHTS, OFFICIAL_HELPLINES, OFFICIAL_PORTALS } from '../../lib/catalog';

const QUICK_SEARCH_ROUTES = [
  { key: 'rti', to: '/rights/rti' },
  { key: 'labour', to: '/rights/labour' },
  { key: 'dv', to: '/rights/domestic-violence' },
  { key: 'consumer', to: '/rights/consumer' },
  { key: 'aid', to: '/legal-aid' },
] as const;

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const getStringList = (key: string): string[] => {
    const val: unknown = t(key, { returnObjects: true });
    return Array.isArray(val) ? val.filter((item): item is string => typeof item === 'string') : [];
  };

  const aiPoints = getStringList('security.aiPoints');
  const vaultPoints = getStringList('security.vaultPoints');

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      navigate('/rights');
      return;
    }
    navigate(`/rights?q=${encodeURIComponent(cleaned)}`);
  }

  return (
    <div>
      {/* 1. HERO BAND — Authoritative Civic Navy with subtle architectural grid */}
      <section className="hero-grid-bg border-b-4 border-gold-600 text-white">
        <div className="civic-container py-12 sm:py-16 lg:py-20">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            {/* Hero Left */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-sm border border-gold-200/30 bg-navy-800/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-gold-200">
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('hero.eyebrow')}</span>
              </div>

              <h1 className="mt-5 font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
                {t('hero.title')}
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ivory-200 sm:text-base">
                {t('hero.subtitle')}
              </p>

              {/* Search / Ask for Help Form */}
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                aria-label={t('hero.searchLabel')}
                className="mt-8 max-w-2xl"
              >
                <label htmlFor="portal-search" className="sr-only">
                  {t('hero.searchLabel')}
                </label>
                <div className="flex flex-col gap-2 rounded-md bg-white p-1.5 shadow-civic-md sm:flex-row sm:items-center">
                  <div className="relative flex flex-1 items-center">
                    <Search
                      className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-ink-500"
                      aria-hidden="true"
                    />
                    <input
                      id="portal-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('hero.searchPlaceholder')}
                      className="w-full bg-transparent px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary shrink-0 rounded px-6 py-2.5"
                  >
                    {t('hero.searchButton')}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ivory-200">
                  <span className="font-medium text-gold-200">
                    {t('hero.quickTopicsLabel')}
                  </span>
                  {QUICK_SEARCH_ROUTES.map((item) => (
                    <Link
                      key={item.key}
                      to={item.to}
                      className="rounded-sm border border-ivory-200/25 bg-navy-800/70 px-2.5 py-1 text-ivory-100 transition-colors hover:border-gold-500 hover:bg-navy-800"
                    >
                      {t(`hero.quickTopics.${item.key}`)}
                    </Link>
                  ))}
                </div>
              </form>
            </div>

            {/* Hero Right — Citizen Quick Services Panel */}
            <aside
              aria-label={t('hero.panelTitle')}
              className="rounded-md border-t-4 border-gold-500 bg-ivory-50 p-5 text-ink-900 shadow-civic-md sm:p-6 lg:col-span-5"
            >
              <div className="border-b border-ivory-300 pb-3">
                <h2 className="font-serif text-lg font-bold text-navy-900">
                  {t('hero.panelTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  {t('hero.panelSubtitle')}
                </p>
              </div>

              <div className="mt-4 divide-y divide-ivory-200">
                {[
                  {
                    to: '/rights',
                    icon: Scale,
                    title: t('hero.actions.rightsTitle'),
                    desc: t('hero.actions.rightsDesc'),
                  },
                  {
                    to: '/legal-aid',
                    icon: MapPin,
                    title: t('hero.actions.aidTitle'),
                    desc: t('hero.actions.aidDesc'),
                  },
                  {
                    to: '/find-advocate',
                    icon: Users,
                    title: t('advocatePage.quickTitle'),
                    desc: t('advocatePage.quickDesc'),
                  },
                  {
                    to: '/navigator',
                    icon: Compass,
                    title: t('hero.actions.navigatorTitle'),
                    desc: t('hero.actions.navigatorDesc'),
                  },
                  {
                    to: '/assistant',
                    icon: Bot,
                    title: t('hero.actions.assistantTitle'),
                    desc: t('hero.actions.assistantDesc'),
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.to}
                      to={action.to}
                      className="group flex items-start justify-between gap-3 py-3.5 transition-colors hover:bg-ivory-100/80"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-ivory-300 bg-white text-navy-900 group-hover:border-gold-500 group-hover:text-gold-700">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-navy-900 group-hover:underline">
                            {action.title}
                          </div>
                          <div className="text-xs text-ink-600">{action.desc}</div>
                        </div>
                      </div>
                      <ArrowRight
                        className="mt-2.5 h-4 w-4 shrink-0 text-ink-500 transition-transform group-hover:translate-x-0.5 group-hover:text-navy-900"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 2. SCOPE LEDGER — Ruled horizontal reference strip */}
      <section aria-label="Platform scope" className="border-b border-ivory-300 bg-white">
        <div className="civic-container py-5">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-ivory-300">
            {[
              { label: t('scope.constitutional'), value: t('scope.constitutionalValue') },
              { label: t('scope.coverage'), value: t('scope.coverageValue') },
              { label: t('scope.languages'), value: t('scope.languagesValue') },
              { label: t('scope.privacy'), value: t('scope.privacyValue') },
              { label: t('scope.accuracy'), value: t('scope.accuracyValue') },
            ].map((item, idx) => (
              <div key={item.label} className={idx > 0 ? 'lg:pl-5' : ''}>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                  {item.label}
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-navy-900">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. EXPLORE YOUR RIGHTS — Numbered Civic Index */}
      <section className="civic-container py-14 sm:py-16">
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-300 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="section-eyebrow">{t('rights.eyebrow')}</div>
            <h2 className="section-title mt-1.5">{t('rights.title')}</h2>
            <p className="mt-2 text-sm text-ink-600">{t('rights.subtitle')}</p>
          </div>
          <Link to="/rights" className="btn-secondary shrink-0">
            <span>{t('rights.viewAll')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_RIGHTS.map((right) => (
            <article
              key={right.slug}
              className="civic-card flex flex-col justify-between border-t-2 border-t-navy-900 p-5 transition-shadow hover:shadow-civic-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-lg font-bold text-gold-700">
                    {right.number}
                  </span>
                  <span className="rounded-sm border border-gold-200 bg-gold-100 px-2 py-0.5 text-[11px] font-semibold text-gold-700">
                    {t('rights.statusScope')}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold text-navy-900">
                  {t(`rights.items.${right.slug}.title`)}
                </h3>
                <p className="mt-1 text-xs font-medium text-ink-500">{right.actRef}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
                  {t(`rights.items.${right.slug}.desc`)}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-ivory-200 pt-3 text-xs">
                <a
                  href={right.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-ink-600 hover:text-navy-900 hover:underline"
                >
                  <span>{right.sourceName}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <Link
                  to={`/rights/${right.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                >
                  <span>{t('rights.readMore')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. FREE LEGAL AID DIRECTORY (KARNATAKA FOCUS) */}
      <section className="border-y border-ivory-300 bg-ivory-200/60">
        <div className="civic-container py-14 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <div className="section-eyebrow">{t('aid.eyebrow')}</div>
              <h2 className="section-title mt-1.5">{t('aid.title')}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-700">
                {t('aid.subtitle')}
              </p>

              <div className="mt-6 rounded-md border border-civic-green/25 bg-civic-green-soft p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-civic-green-text"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-civic-green-text">
                      {t('aid.verifyPromiseTitle')}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-civic-green-text/90">
                      {t('aid.verifyPromiseText')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Link to="/legal-aid" className="btn-primary">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>{t('aid.cta')}</span>
                </Link>
              </div>
            </div>

            {/* Institutional Hierarchy Ladder */}
            <div className="civic-card divide-y divide-ivory-200 p-2 lg:col-span-6">
              {(
                [
                  { code: 'TIER 1', key: 'nalsa', url: 'https://nalsa.gov.in/' },
                  { code: 'TIER 2', key: 'kslsa', url: 'https://kslsa.kar.nic.in/' },
                  { code: 'TIER 3', key: 'dlsa', url: 'https://kslsa.kar.nic.in/' },
                  { code: 'TIER 4', key: 'tlsc', url: 'https://nalsa.gov.in/' },
                ] as const
              ).map((tier) => (
                <div
                  key={tier.key}
                  className="flex items-center justify-between gap-4 px-4 py-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-sm bg-navy-100 px-2 py-1 text-[10px] font-bold tracking-wider text-navy-900">
                      {tier.code}
                    </span>
                    <span className="text-sm font-semibold text-ink-900">
                      {t(`aid.tiers.${tier.key}`)}
                    </span>
                  </div>
                  <a
                    href={tier.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Official website for ${t(`aid.tiers.${tier.key}`)}`}
                    className="shrink-0 text-navy-900 hover:text-gold-700"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW NYAYASETU WORKS */}
      <section className="civic-container py-14 sm:py-16">
        <div className="max-w-2xl">
          <div className="section-eyebrow">{t('how.eyebrow')}</div>
          <h2 className="section-title mt-1.5">{t('how.title')}</h2>
          <p className="mt-2 text-sm text-ink-600">{t('how.subtitle')}</p>
        </div>

        <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { num: '1', icon: Search, title: t('how.steps.s1Title'), desc: t('how.steps.s1Desc') },
            { num: '2', icon: Scale, title: t('how.steps.s2Title'), desc: t('how.steps.s2Desc') },
            { num: '3', icon: FileText, title: t('how.steps.s3Title'), desc: t('how.steps.s3Desc') },
            { num: '4', icon: Users, title: t('how.steps.s4Title'), desc: t('how.steps.s4Desc') },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.num} className="border-t-2 border-navy-900 pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-xl font-bold text-gold-700">
                    0{step.num}
                  </span>
                  <Icon className="h-4 w-4 text-navy-800" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-navy-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{step.desc}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 6. AI ASSISTANT & ZERO-TRUST PRIVACY */}
      <section className="border-y border-ivory-300 bg-white">
        <div className="civic-container py-14 sm:py-16">
          <div className="max-w-2xl">
            <div className="section-eyebrow">{t('security.eyebrow')}</div>
            <h2 className="section-title mt-1.5">{t('security.title')}</h2>
            <p className="mt-2 text-sm text-ink-600">{t('security.subtitle')}</p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* AI Column */}
            <div className="rounded-md border border-ivory-300 bg-ivory-50 p-6">
              <div className="flex items-center gap-2.5 text-navy-900">
                <ShieldCheck className="h-5 w-5 text-gold-700" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">{t('security.aiTitle')}</h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-700">
                {aiPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-900"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/assistant"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-700 hover:underline"
              >
                <span>{t('security.aiCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Vault Column */}
            <div className="rounded-md border border-ivory-300 bg-ivory-50 p-6">
              <div className="flex items-center gap-2.5 text-navy-900">
                <Lock className="h-5 w-5 text-gold-700" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">{t('security.vaultTitle')}</h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-700">
                {vaultPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-900"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/vault"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-700 hover:underline"
              >
                <span>{t('security.vaultCta')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. OFFICIAL HELPLINES & PRIMARY SOURCES */}
      <section className="civic-container py-14 sm:py-16">
        <div className="max-w-2xl">
          <div className="section-eyebrow">{t('helplines.eyebrow')}</div>
          <h2 className="section-title mt-1.5">{t('helplines.title')}</h2>
          <p className="mt-2 text-sm text-ink-600">{t('helplines.subtitle')}</p>
        </div>

        <div className="civic-card mt-8 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ivory-300 bg-navy-900 text-xs uppercase tracking-wider text-ivory-100">
                <th className="px-4 py-3 font-semibold">{t('helplines.colNumber')}</th>
                <th className="px-4 py-3 font-semibold">{t('helplines.colService')}</th>
                <th className="px-4 py-3 font-semibold">{t('helplines.colAuthority')}</th>
                <th className="px-4 py-3 font-semibold">{t('helplines.colSource')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 bg-white">
              {OFFICIAL_HELPLINES.map((line) => (
                <tr key={line.id} className="hover:bg-ivory-50">
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <a
                      href={`tel:${line.number}`}
                      className="inline-flex items-center gap-1.5 font-bold text-navy-900 hover:underline"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                      <span>{line.number}</span>
                    </a>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-ink-900">
                    {t(line.nameKey)}
                  </td>
                  <td className="px-4 py-3.5 text-ink-600">{line.authority}</td>
                  <td className="px-4 py-3.5">
                    <a
                      href={line.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                    >
                      <span>{t(line.noteKey)}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Official Portals Strip */}
        <div className="mt-10">
          <h3 className="text-xs font-bold uppercase tracking-widest text-ink-600">
            {t('helplines.portalsTitle')}
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {OFFICIAL_PORTALS.map((portal) => (
              <a
                key={portal.url}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="civic-card flex items-start justify-between gap-2 p-3.5 transition-colors hover:border-navy-700 hover:bg-ivory-50"
              >
                <div>
                  <div className="text-sm font-bold text-navy-900">{portal.label}</div>
                  <div className="mt-0.5 text-xs text-ink-600">{portal.description}</div>
                </div>
                <ExternalLink
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
