import { useMemo, useState } from 'react';
import { ExternalLink, MapPin, PhoneCall, ShieldAlert, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLegalKnowledge } from '../../hooks/useLegalKnowledge';
import { pickLang } from '../../types/legal';
import {
  VerificationBadge,
  LoadingPanel,
  ErrorPanel,
} from '../../components/common/StatusUI';

const INSTITUTION_TYPES = ['ALL', 'NALSA', 'KSLSA', 'DLSA', 'TLSC', 'LOK_ADALAT'] as const;

export function LegalAidDirectoryPage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  const { data, loading, error } = useLegalKnowledge();

  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');

  const sourceMap = useMemo(() => {
    const map = new Map<string, { authority: string; url: string }>();
    data?.sources.forEach((s) => map.set(s.id, { authority: s.authority, url: s.url }));
    return map;
  }, [data]);

  const filteredOffices = useMemo(() => {
    if (!data) return [];
    const term = searchText.trim().toLowerCase();
    return data.offices.filter((office) => {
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
          office.institution_type,
        ]
          .join(' ')
          .toLowerCase()
          .includes(term);
      return matchesDistrict && matchesType && matchesSearch;
    });
  }, [data, selectedDistrict, selectedType, searchText]);

  return (
    <div>
      {/* Page Header */}
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            Legal Services Authorities Act, 1987 · Karnataka Focus
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Find Free Legal Aid Directory
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ivory-200">
            Statutory network of NALSA, KSLSA, District Legal Services Authorities
            (Bengaluru Urban &amp; Bengaluru Rural), Taluk Committees, and Lok Adalats.
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        {/* Strict Zero-Fabrication Notice */}
        <div className="mb-8 flex items-start gap-3 rounded-md border border-gold-200 bg-civic-amber-soft p-4 text-xs leading-relaxed text-civic-amber sm:text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Strict Verification Policy:</strong> NyayaSetu never publishes
            fictional street addresses, landlines, or GPS pins. Entries awaiting live
            manual verification against official KSLSA/NALSA records are explicitly marked{' '}
            <strong>&ldquo;Needs Verification&rdquo;</strong> with direct links to the
            official government portal.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="civic-card mb-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="state-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              State
            </label>
            <select
              id="state-filter"
              defaultValue="KA"
              disabled
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-ivory-100 px-3 py-2 text-sm text-ink-700"
            >
              <option value="KA">Karnataka (Initial Focus)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="district-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              District
            </label>
            <select
              id="district-filter"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900"
            >
              <option value="ALL">All Focus Areas (+ National/State)</option>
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
              Authority Type
            </label>
            <select
              id="type-filter"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900"
            >
              {INSTITUTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'All Authorities' : type.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="office-search"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
            >
              Search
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
                placeholder="DLSA, Lok Adalat, taluk..."
                className="w-full rounded-md border border-ivory-300 bg-white py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500"
              />
            </div>
          </div>
        </div>

        {loading && <LoadingPanel label="Loading legal aid directory…" />}
        {error && <ErrorPanel message={error} />}

        {data && (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredOffices.length === 0 ? (
              <div className="civic-card col-span-full p-8 text-center text-sm text-ink-600">
                No legal aid records match your filters. Try resetting filters to view
                National and State authorities.
              </div>
            ) : (
              filteredOffices.map((office) => {
                const src = sourceMap.get(office.source_id);
                return (
                  <article
                    key={office.id}
                    className="civic-card flex flex-col justify-between border-t-2 border-t-navy-900 p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-navy-900">
                          {office.institution_type.replace('_', ' ')}
                        </span>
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
                        <div className="flex items-start justify-between gap-2">
                          <dt className="font-semibold text-ink-600">Helpline Reference</dt>
                          <dd className="inline-flex items-center gap-1 font-bold text-navy-900">
                            <PhoneCall className="h-3 w-3 text-gold-700" aria-hidden="true" />
                            <a href="tel:15100" className="hover:underline">
                              {office.helpline ?? 'Needs verification'}
                            </a>
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <dt className="font-semibold text-ink-600">Street Address</dt>
                          <dd className="text-right text-ink-600">
                            {office.address ?? 'Needs Verification (see official portal)'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <dt className="font-semibold text-ink-600">Direct Phone / Email</dt>
                          <dd className="text-right text-ink-600">
                            {office.phone ?? 'Needs Verification'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <dt className="font-semibold text-ink-600">Map Pin (OpenStreetMap)</dt>
                          <dd className="inline-flex items-center gap-1 text-right text-ink-600">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {office.lat !== null && office.lng !== null
                                ? `${office.lat}, ${office.lng}`
                                : 'Pending coordinate verification'}
                            </span>
                          </dd>
                        </div>
                      </dl>

                      <p className="mt-3 text-xs leading-relaxed text-ink-500">
                        {pickLang(office.verification_note, lang)}
                      </p>
                    </div>

                    {src && (
                      <div className="mt-5 border-t border-ivory-200 pt-3">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                        >
                          <span>Verify at {src.authority}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}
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
