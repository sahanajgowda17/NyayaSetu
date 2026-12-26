import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowRight, ExternalLink, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLegalKnowledge } from '../../hooks/useLegalKnowledge';
import { pickLang } from '../../types/legal';
import {
  VerificationBadge,
  LoadingPanel,
  ErrorPanel,
} from '../../components/common/StatusUI';

export function RightsCentrePage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const { data, loading, error } = useLegalKnowledge();

  const filteredRights = useMemo(() => {
    if (!data) return [];
    const term = query.trim().toLowerCase();
    if (!term) return data.rights;
    return data.rights.filter((right) => {
      const haystack = [
        right.title.en,
        right.title.kn,
        right.title.hi,
        right.summary.en,
        right.summary.kn,
        right.summary.hi,
        right.act_reference,
        ...right.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [data, query]);

  const sourceMap = useMemo(() => {
    const map = new Map<string, { title: string; url: string }>();
    data?.sources.forEach((s) => map.set(s.id, { title: s.title, url: s.url }));
    return map;
  }, [data]);

  function updateQuery(value: string) {
    if (!value.trim()) {
      setSearchParams({});
    } else {
      setSearchParams({ q: value });
    }
  }

  return (
    <div>
      {/* Civic Page Header */}
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            NyayaSetu · Externalized Verified Knowledge Base
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Rights Awareness Centre
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ivory-200">
            Simple-language explanations of core legal and constitutional rights in
            India, loaded from structured source-linked records. Always confirm current
            statutory amendments directly on India Code or the linked official portal.
          </p>

          {/* Search bar */}
          <div className="mt-6 max-w-2xl">
            <label htmlFor="rights-search" className="sr-only">
              Search legal rights in English, Kannada, or Hindi
            </label>
            <div className="flex items-center rounded-md bg-white px-3 shadow-civic">
              <Search className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
              <input
                id="rights-search"
                type="search"
                value={query}
                onChange={(e) => updateQuery(e.target.value)}
                placeholder="Search by topic, Act, or keyword (e.g., RTI, salary, consumer, ಪಹಣಿ, घरेलू हिंसा)..."
                className="w-full bg-transparent px-3 py-3 text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => updateQuery('')}
                  aria-label="Clear search"
                  className="rounded p-1 text-ink-500 hover:bg-ivory-200 hover:text-ink-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="civic-container py-10 sm:py-12">
        {loading && <LoadingPanel label="Loading verified legal rights…" />}
        {error && <ErrorPanel message={error} />}

        {data && (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-600">
              <span>
                Showing <strong className="text-navy-900">{filteredRights.length}</strong> of{' '}
                {data.rights.length} core legal topics
                {query ? ` for “${query}”` : ''}
              </span>
              <span>Content loaded externally from verified JSON seed layer</span>
            </div>

            {filteredRights.length === 0 ? (
              <div className="civic-card p-10 text-center">
                <p className="text-base font-semibold text-navy-900">
                  No matching legal rights found for “{query}”.
                </p>
                <p className="mt-1 text-sm text-ink-600">
                  Try broader terms like RTI, wages, domestic violence, consumer, land,
                  Constitution, or legal aid.
                </p>
                <button
                  type="button"
                  onClick={() => updateQuery('')}
                  className="btn-secondary mt-4"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {filteredRights.map((right) => {
                  const primarySource = sourceMap.get(right.source_ids[0]);
                  return (
                    <article
                      key={right.slug}
                      className="civic-card flex flex-col justify-between border-t-2 border-t-navy-900 p-6 transition-shadow hover:shadow-civic-md"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-serif text-lg font-bold text-gold-700">
                            {right.number}
                          </span>
                          <VerificationBadge
                            status={right.verification_status}
                            lastVerified={right.last_verified_at}
                          />
                        </div>

                        <h2 className="mt-3 text-lg font-bold text-navy-900">
                          {pickLang(right.title, lang)}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-ink-500">
                          {right.act_reference}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-ink-700">
                          {pickLang(right.summary, lang)}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-4 text-xs">
                        {primarySource ? (
                          <a
                            href={primarySource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-ink-600 hover:text-navy-900 hover:underline"
                          >
                            <span>Official Source</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span />
                        )}

                        <Link
                          to={`/rights/${right.slug}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                        >
                          <span>Read guide &amp; checklist</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
