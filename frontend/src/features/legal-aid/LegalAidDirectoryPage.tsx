import { useMemo, useState } from 'react';
import {
  ExternalLink,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Search,
  Navigation,
  Mail,
  ArrowRight,
  Scale,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLegalKnowledge } from '../../hooks/useLegalKnowledge';
import { pickLang } from '../../types/legal';
import {
  VerificationBadge,
  LoadingPanel,
  ErrorPanel,
} from '../../components/common/StatusUI';
import { LegalAidMap } from './LegalAidMap';

const INSTITUTION_TYPES = ['ALL', 'NALSA', 'KSLSA', 'DLSA', 'TLSC', 'LOK_ADALAT'] as const;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function LegalAidDirectoryPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  const { data, loading, error } = useLegalKnowledge();

  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');
  const [focusedOfficeId, setFocusedOfficeId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const sourceMap = useMemo(() => {
    const map = new Map<string, { authority: string; url: string }>();
    data?.sources.forEach((s) => map.set(s.id, { authority: s.authority, url: s.url }));
    return map;
  }, [data]);

  const filteredOffices = useMemo(() => {
    if (!data) return [];
    const term = searchText.trim().toLowerCase();
    const list = data.offices.filter((office) => {
      const matchesDistrict =
        selectedDistrict === 'ALL' ||
        office.district_code === 'ALL' ||
        office.district_code === selectedDistrict;
      const matchesType =
        selectedType === 'ALL' || office.institution_type === selectedType;
      const matchesSearch =
        !term ||
        [
          office.name.en,
          office.name.kn,
          office.name.hi,
          office.coverage_note.en,
          office.address ?? '',
          office.institution_type,
        ]
          .join(' ')
          .toLowerCase()
          .includes(term);
      return matchesDistrict && matchesType && matchesSearch;
    });

    if (!userCoords) return list;
    return [...list].sort((a, b) => {
      const distA =
        a.lat !== null && a.lng !== null
          ? haversineKm(userCoords.lat, userCoords.lng, a.lat, a.lng)
          : Number.POSITIVE_INFINITY;
      const distB =
        b.lat !== null && b.lng !== null
          ? haversineKm(userCoords.lat, userCoords.lng, b.lat, b.lng)
          : Number.POSITIVE_INFINITY;
      return distA - distB;
    });
  }, [data, selectedDistrict, selectedType, searchText, userCoords]);

  function handleLocateUser() {
    if (!('geolocation' in navigator)) {
      setLocError(t('legalAidPage.locationDenied'));
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setFocusedOfficeId(null);
        setLocating(false);
      },
      () => {
        setLocError(t('legalAidPage.locationDenied'));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  return (
    <div>
      {/* Page Header */}
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            {t('legalAidPage.eyebrow')}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {t('legalAidPage.title')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ivory-200">
            {t('legalAidPage.subtitle')}
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        {/* Verification Standard Notice */}
        <div className="mb-6 flex items-start gap-3 rounded-md border border-civic-green/25 bg-civic-green-soft p-4 text-xs leading-relaxed text-civic-green-text sm:text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>{t('legalAidPage.policyPrefix')}</strong> {t('legalAidPage.policyBody')}
          </p>
        </div>

        {/* Vetted Advocate & Pro Bono Pathway Matcher Banner */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-md border border-gold-200 bg-navy-900 p-5 text-white shadow-civic sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded border border-gold-200/30 bg-navy-800 text-gold-200">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-base font-bold text-white sm:text-lg">
                {t('advocatePage.bannerTitle')}
              </h2>
              <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-ivory-200">
                {t('advocatePage.bannerBody')}
              </p>
            </div>
          </div>
          <Link
            to="/find-advocate"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-gold-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-gold-700"
          >
            <span>{t('advocatePage.bannerCta')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Interactive OpenStreetMap Section */}
        <div className="civic-card mb-8 border-t-4 border-t-gold-600 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-navy-900">
                {t('legalAidPage.mapTitle')}
              </h2>
              <p className="text-xs text-ink-600">{t('legalAidPage.mapSubtitle')}</p>
            </div>

            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={handleLocateUser}
                disabled={locating}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-60"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {locating ? t('legalAidPage.locating') : t('legalAidPage.useMyLocation')}
                </span>
              </button>
              <span className="text-[11px] text-ink-500">
                {t('legalAidPage.locationPrivacyNote')}
              </span>
            </div>
          </div>

          {locError && (
            <p role="alert" className="mb-3 rounded bg-civic-amber-soft px-3 py-2 text-xs text-civic-amber">
              {locError}
            </p>
          )}

          {data && (
            <LegalAidMap
              offices={filteredOffices}
              lang={lang}
              focusedOfficeId={focusedOfficeId}
              userCoords={userCoords}
              labels={{
                verifyAddress: t('legalAidPage.needsVerifyPortal'),
                openDirections: t('legalAidPage.directions'),
                telLabel: t('legalAidPage.phoneEmail'),
                yourLocation: t('legalAidPage.locationPrivacyNote'),
                ariaLabel: t('legalAidPage.mapTitle'),
              }}
              onSelectOffice={setFocusedOfficeId}
            />
          )}
        </div>

        {/* Filter Controls */}
        <div className="civic-card mb-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="state-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              {t('legalAidPage.stateLabel')}
            </label>
            <select
              id="state-filter"
              defaultValue="KA"
              disabled
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-ivory-100 px-3 py-2 text-sm text-ink-700"
            >
              <option value="KA">{t('legalAidPage.stateKarnataka')}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="district-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              {t('legalAidPage.districtLabel')}
            </label>
            <select
              id="district-filter"
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setFocusedOfficeId(null);
              }}
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900"
            >
              <option value="ALL">{t('legalAidPage.districtAll')}</option>
              {data?.districts.map((dist) => (
                <option key={dist.code} value={dist.code}>
                  {pickLang(dist.name, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="type-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              {t('legalAidPage.typeLabel')}
            </label>
            <select
              id="type-filter"
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setFocusedOfficeId(null);
              }}
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900"
            >
              {INSTITUTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? t('legalAidPage.typeAll') : type.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="office-search"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              {t('legalAidPage.searchLabel')}
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-500"
                aria-hidden="true"
              />
              <input
                id="office-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t('legalAidPage.searchPlaceholder')}
                className="w-full rounded-md border border-ivory-300 bg-white py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500"
              />
            </div>
          </div>
        </div>

        {loading && <LoadingPanel label={t('rightsPage.loading')} />}
        {error && <ErrorPanel message={error} />}

        {data && (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredOffices.length === 0 ? (
              <div className="civic-card col-span-full p-8 text-center text-sm text-ink-600">
                {t('legalAidPage.empty')}
              </div>
            ) : (
              filteredOffices.map((office) => {
                const src = sourceMap.get(office.source_id);
                const distance =
                  userCoords && office.lat !== null && office.lng !== null
                    ? haversineKm(userCoords.lat, userCoords.lng, office.lat, office.lng).toFixed(1)
                    : null;
                const isFocused = focusedOfficeId === office.id;

                return (
                  <article
                    key={office.id}
                    className={`civic-card flex flex-col justify-between border-t-2 p-6 transition-shadow ${
                      isFocused ? 'border-t-gold-600 ring-1 ring-gold-500' : 'border-t-navy-900'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-navy-900">
                            {office.institution_type.replace('_', ' ')}
                          </span>
                          {distance && (
                            <span className="rounded-sm bg-gold-100 px-2 py-0.5 text-[11px] font-semibold text-gold-700">
                              {t('legalAidPage.distanceKm', { km: distance })}
                            </span>
                          )}
                        </div>
                        <VerificationBadge
                          status={office.verification_status}
                          lastVerified={office.last_verified_at}
                        />
                      </div>

                      <h2 className="mt-3 text-base font-bold text-navy-900">
                        {pickLang(office.name, lang)}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-ink-700">
                        {pickLang(office.coverage_note, lang)}
                      </p>

                      <dl className="mt-4 space-y-2 rounded-md border border-ivory-200 bg-ivory-50 p-3.5 text-xs">
                        <div className="flex items-start justify-between gap-3">
                          <dt className="shrink-0 font-semibold text-ink-600">
                            {t('legalAidPage.helplineRef')}
                          </dt>
                          <dd className="inline-flex items-center gap-1 font-bold text-navy-900">
                            <PhoneCall className="h-3 w-3 text-gold-700" aria-hidden="true" />
                            <a href="tel:15100" className="hover:underline">
                              {office.helpline ?? t('badges.needsVerification')}
                            </a>
                          </dd>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <dt className="shrink-0 font-semibold text-ink-600">
                            {t('legalAidPage.address')}
                          </dt>
                          <dd className="text-right text-ink-700">
                            {office.address ?? t('legalAidPage.needsVerifyPortal')}
                          </dd>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <dt className="shrink-0 font-semibold text-ink-600">
                            {t('legalAidPage.phoneEmail')}
                          </dt>
                          <dd className="space-y-0.5 text-right text-ink-700">
                            <div>{office.phone ?? t('badges.needsVerification')}</div>
                            {office.email && (
                              <a
                                href={`mailto:${office.email}`}
                                className="inline-flex items-center gap-1 text-navy-800 hover:underline"
                              >
                                <Mail className="h-3 w-3" aria-hidden="true" />
                                <span>{office.email}</span>
                              </a>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <p className="mt-3 text-xs leading-relaxed text-ink-500">
                        {pickLang(office.verification_note, lang)}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-3">
                      {src && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                        >
                          <span>
                            {t('legalAidPage.verifyAt')} {src.authority}
                          </span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}

                      {office.lat !== null && office.lng !== null && (
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setFocusedOfficeId(office.id);
                              window.scrollTo({ top: 180, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('legalAidPage.viewOnMap')}</span>
                          </button>
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${office.lat},${office.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:underline"
                          >
                            <Navigation className="h-3 w-3" aria-hidden="true" />
                            <span>{t('legalAidPage.directions')}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}
      </section>
    </div>
  );
}
