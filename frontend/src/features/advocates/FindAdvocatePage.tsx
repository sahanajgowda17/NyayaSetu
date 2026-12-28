import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Scale,
  ExternalLink,
  MapPin,
  PhoneCall,
  CheckCircle2,
  Circle,
  AlertTriangle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { loadAdvocatePathways, loadLegalKnowledge } from '../../lib/dataClient';
import {
  pickLang,
  pickLangList,
  type AdvocatePathwaysDataset,
  type LegalAidOffice,
  type LegalSource,
} from '../../types/legal';
import { LoadingPanel, ErrorPanel } from '../../components/common/StatusUI';

type RepPreference = 'ALL' | 'free_legal_aid' | 'pro_bono';

export function FindAdvocatePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';

  const [dataset, setDataset] = useState<AdvocatePathwaysDataset | null>(null);
  const [offices, setOffices] = useState<LegalAidOffice[]>([]);
  const [sources, setSources] = useState<LegalSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIssueId, setSelectedIssueId] = useState('general-aid');
  const [selectedDistrict, setSelectedDistrict] = useState<'KA-BLR-U' | 'KA-BLR-R' | 'OTHER'>('KA-BLR-U');
  const [repPreference, setRepPreference] = useState<RepPreference>('ALL');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    Promise.all([loadAdvocatePathways(), loadLegalKnowledge()])
      .then(([advData, knowledge]) => {
        if (!active) return;
        setDataset(advData);
        setOffices(knowledge.offices);
        setSources(knowledge.sources);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load advocate pathways.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sourceMap = useMemo(() => {
    const map = new Map<string, LegalSource>();
    sources.forEach((s) => map.set(s.id, s));
    return map;
  }, [sources]);

  const selectedIssue = useMemo(() => {
    if (!dataset) return null;
    return dataset.issue_mappings.find((m) => m.id === selectedIssueId) ?? dataset.issue_mappings[0];
  }, [dataset, selectedIssueId]);

  const matchedPathways = useMemo(() => {
    if (!dataset || !selectedIssue) return [];
    const byId = new Map(dataset.pathways.map((p) => [p.id, p]));
    return selectedIssue.pathway_ids
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .filter((p) => repPreference === 'ALL' || p.category === repPreference);
  }, [dataset, selectedIssue, repPreference]);

  const matchedOffices = useMemo(() => {
    if (selectedDistrict === 'OTHER') {
      return offices.filter((o) => o.district_code === 'ALL').slice(0, 3);
    }
    return offices
      .filter((o) => o.district_code === selectedDistrict || o.institution_type === 'KSLSA')
      .slice(0, 3);
  }, [offices, selectedDistrict]);

  const totalChecks = dataset?.verification_checklist.length ?? 7;
  const completedChecks = Object.values(checkedIds).filter(Boolean).length;

  function toggleCheck(id: string) {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div>
      {/* Header Band */}
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10 sm:py-12">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('advocatePage.eyebrow')}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {t('advocatePage.title')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ivory-200">
            {t('advocatePage.subtitle')}
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        {/* Transparency Policy: Why No Star Ratings */}
        <div className="mb-8 flex items-start gap-3 rounded-md border border-gold-200 bg-civic-amber-soft p-4 text-xs leading-relaxed text-civic-amber sm:text-sm">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <strong className="font-bold">{t('advocatePage.noRatingTitle')}</strong>
            <p className="mt-1">{t('advocatePage.noRatingBody')}</p>
          </div>
        </div>

        {loading && <LoadingPanel label={t('advocatePage.loading')} />}
        {error && <ErrorPanel message={error} />}

        {dataset && selectedIssue && (
          <div className="space-y-10">
            {/* Step-based Matcher Controls */}
            <div className="civic-card border-t-4 border-t-navy-900 p-6">
              <h2 className="font-serif text-xl font-bold text-navy-900">
                {t('advocatePage.matcherTitle')}
              </h2>
              <p className="mt-1 text-xs text-ink-600">{t('advocatePage.matcherSubtitle')}</p>

              <div className="mt-5 grid gap-5 md:grid-cols-3">
                <div>
                  <label
                    htmlFor="advocate-issue"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                  >
                    {t('advocatePage.issueLabel')}
                  </label>
                  <select
                    id="advocate-issue"
                    value={selectedIssueId}
                    onChange={(e) => setSelectedIssueId(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2.5 text-sm text-ink-900"
                  >
                    {dataset.issue_mappings.map((m) => (
                      <option key={m.id} value={m.id}>
                        {pickLang(m.label, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="advocate-district"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                  >
                    {t('advocatePage.locationLabel')}
                  </label>
                  <select
                    id="advocate-district"
                    value={selectedDistrict}
                    onChange={(e) =>
                      setSelectedDistrict(e.target.value as 'KA-BLR-U' | 'KA-BLR-R' | 'OTHER')
                    }
                    className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2.5 text-sm text-ink-900"
                  >
                    <option value="KA-BLR-U">{t('advocatePage.locBlrUrban')}</option>
                    <option value="KA-BLR-R">{t('advocatePage.locBlrRural')}</option>
                    <option value="OTHER">{t('advocatePage.locOther')}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="advocate-pref"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                  >
                    {t('advocatePage.preferenceLabel')}
                  </label>
                  <select
                    id="advocate-pref"
                    value={repPreference}
                    onChange={(e) => setRepPreference(e.target.value as RepPreference)}
                    className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2.5 text-sm text-ink-900"
                  >
                    <option value="ALL">{t('advocatePage.prefAll')}</option>
                    <option value="free_legal_aid">{t('advocatePage.prefFreeAid')}</option>
                    <option value="pro_bono">{t('advocatePage.prefProBono')}</option>
                  </select>
                </div>
              </div>

              {/* Recommended Forum Banner */}
              <div className="mt-6 flex flex-col justify-between gap-4 rounded-md border border-navy-200 bg-navy-50 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('advocatePage.forumLabel')}</span>
                  </div>
                  <p className="text-sm font-bold text-navy-900">
                    {pickLang(selectedIssue.forum, lang)}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                      <PhoneCall className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                      {t('advocatePage.helplineLabel')}: {selectedIssue.helpline}
                    </span>
                    <a
                      href={selectedIssue.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-navy-900 underline hover:text-gold-700"
                    >
                      <span>{selectedIssue.official_label}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <Link
                  to={`/rights/${selectedIssue.right_slug}`}
                  className="btn-secondary shrink-0 px-4 py-2 text-xs"
                >
                  <span>{t('advocatePage.readGuideBtn')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Matched Official Advocate Pathways */}
            <div>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-ivory-300 pb-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    {t('advocatePage.pathwaysHeading')}
                  </h2>
                  <p className="text-xs text-ink-600">{t('advocatePage.pathwaysSubtitle')}</p>
                </div>
                <span className="text-[11px] text-ink-500">
                  {t('advocatePage.verifiedOn')}: {dataset.last_verified_at}
                </span>
              </div>

              {matchedPathways.length === 0 ? (
                <div className="civic-card p-6 text-sm text-ink-600">
                  {t('advocatePage.noFilterMatch')}
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {matchedPathways.map((pw) => {
                    const src = sourceMap.get(pw.source_id);
                    return (
                      <article
                        key={pw.id}
                        className="civic-card flex flex-col justify-between border-t-2 border-t-gold-600 p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-sm bg-civic-green-soft px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-civic-green-text">
                              {pw.category === 'free_legal_aid'
                                ? t('advocatePage.badgeFreePanel')
                                : t('advocatePage.badgeProBono')}
                            </span>
                            {pw.helpline && (
                              <a
                                href={`tel:${pw.helpline}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:underline"
                              >
                                <PhoneCall className="h-3 w-3 text-gold-700" aria-hidden="true" />
                                {pw.helpline}
                              </a>
                            )}
                          </div>

                          <h3 className="mt-3 text-base font-bold text-navy-900">
                            {pickLang(pw.name, lang)}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-ink-700">
                            {pickLang(pw.summary, lang)}
                          </p>

                          <dl className="mt-4 space-y-2 rounded-md border border-ivory-200 bg-ivory-50 p-3 text-xs">
                            <div>
                              <dt className="font-bold text-ink-600">
                                {t('advocatePage.vettingLabel')}
                              </dt>
                              <dd className="mt-0.5 text-ink-800">{pickLang(pw.vetting_note, lang)}</dd>
                            </div>
                            <div>
                              <dt className="font-bold text-ink-600">
                                {t('advocatePage.costLabel')}
                              </dt>
                              <dd className="mt-0.5 text-ink-800">{pickLang(pw.cost_label, lang)}</dd>
                            </div>
                          </dl>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-3 text-xs">
                          <a
                            href={pw.portal_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                          >
                            <span>
                              {t('advocatePage.openOfficialPortal')}
                              {src ? ` (${src.authority.split(',')[0]})` : ''}
                            </span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                          <Link
                            to="/legal-aid"
                            className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('advocatePage.viewMapLink')}</span>
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Nearest Verified Offices Preview + Section 12 Info */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="civic-card p-6">
                <div className="flex items-center justify-between gap-2 border-b border-ivory-200 pb-3">
                  <h2 className="font-serif text-lg font-bold text-navy-900">
                    {t('advocatePage.officesPreviewTitle')}
                  </h2>
                  <Link
                    to="/legal-aid"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline"
                  >
                    <span>{t('advocatePage.openFullMap')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="mt-4 divide-y divide-ivory-200 text-xs">
                  {matchedOffices.map((o) => (
                    <li key={o.id} className="py-3">
                      <div className="font-bold text-navy-900">{pickLang(o.name, lang)}</div>
                      <p className="mt-0.5 text-ink-600">
                        {o.address ?? t('legalAidPage.needsVerifyPortal')}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-ink-500">
                        {o.helpline && (
                          <span className="font-semibold text-navy-800">
                            Helpline: {o.helpline}
                          </span>
                        )}
                        {o.lat !== null && o.lng !== null && (
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-gold-700 hover:underline"
                          >
                            {t('legalAidPage.directions')} →
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="civic-card p-6">
                <h2 className="font-serif text-lg font-bold text-navy-900">
                  {t('advocatePage.section12Title')}
                </h2>
                <p className="mt-1 text-xs text-ink-600">{t('advocatePage.section12Note')}</p>
                <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-ink-800 sm:text-sm">
                  {pickLangList(dataset.section12_categories, lang).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 7-Point Honest Advocate Verification & Fraud-Prevention Checklist */}
            <div className="civic-card border-t-4 border-t-gold-600 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-700">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('advocatePage.checklistEyebrow')}</span>
                  </div>
                  <h2 className="mt-1 font-serif text-xl font-bold text-navy-900">
                    {t('advocatePage.checklistTitle')}
                  </h2>
                  <p className="mt-1 text-xs text-ink-600">{t('advocatePage.checklistSubtitle')}</p>
                </div>

                <div className="rounded-md border border-ivory-300 bg-ivory-50 px-4 py-2 text-center">
                  <div className="text-lg font-bold text-navy-900">
                    {completedChecks} / {totalChecks}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                    {t('advocatePage.checksDone')}
                  </div>
                </div>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-ivory-200">
                <div
                  className="h-full bg-civic-green transition-all duration-300"
                  style={{ width: `${Math.round((completedChecks / totalChecks) * 100)}%` }}
                />
              </div>

              <ul className="mt-5 grid gap-3 md:grid-cols-2">
                {dataset.verification_checklist.map((item) => {
                  const isDone = Boolean(checkedIds[item.id]);
                  return (
                    <li key={item.id}>
                      <div
                        className={`flex h-full items-start gap-3 rounded-md border p-4 transition-colors ${
                          isDone
                            ? 'border-civic-green/35 bg-civic-green-soft/60'
                            : 'border-ivory-200 bg-ivory-50/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleCheck(item.id)}
                          aria-pressed={isDone}
                          aria-label={pickLang(item.title, lang)}
                          className="mt-0.5 shrink-0 text-navy-900 focus-visible:outline-gold-600"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-civic-green" aria-hidden="true" />
                          ) : (
                            <Circle className="h-5 w-5 text-ink-400" aria-hidden="true" />
                          )}
                        </button>
                        <div className="text-xs leading-relaxed">
                          <button
                            type="button"
                            onClick={() => toggleCheck(item.id)}
                            className="text-left text-sm font-bold text-navy-900 hover:underline"
                          >
                            {pickLang(item.title, lang)}
                          </button>
                          <p className="mt-1 text-ink-700">{pickLang(item.detail, lang)}</p>
                          {item.link_url && item.link_label && (
                            <a
                              href={item.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                            >
                              <span>{item.link_label}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
