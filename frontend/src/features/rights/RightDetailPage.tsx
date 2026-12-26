import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Printer,
  AlertTriangle,
  MapPin,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLegalKnowledge } from '../../hooks/useLegalKnowledge';
import { pickLang, pickLangList } from '../../types/legal';
import {
  VerificationBadge,
  LoadingPanel,
  ErrorPanel,
} from '../../components/common/StatusUI';

export function RightDetailPage() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  const { data, loading, error } = useLegalKnowledge();
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});

  const right = useMemo(
    () => data?.rights.find((item) => item.slug === slug),
    [data, slug]
  );

  const sources = useMemo(() => {
    if (!data || !right) return [];
    return right.source_ids
      .map((id) => data.sources.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [data, right]);

  if (loading) {
    return (
      <section className="civic-container py-12">
        <LoadingPanel label="Loading legal right guide…" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="civic-container py-12">
        <ErrorPanel message={error} />
      </section>
    );
  }

  if (!right) {
    return (
      <section className="civic-container py-16">
        <div className="civic-card mx-auto max-w-2xl p-8 text-center">
          <h1 className="font-serif text-2xl font-bold text-navy-900">
            Legal topic not found
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            This rights guide does not exist in the current verified catalogue.
          </p>
          <Link to="/rights" className="btn-primary mt-5">
            Back to Rights Centre
          </Link>
        </div>
      </section>
    );
  }

  const docs = pickLangList(right.documents, lang);
  const examples = pickLangList(right.examples, lang);
  const steps = pickLangList(right.next_steps, lang);

  return (
    <article className="civic-container py-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/rights"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 hover:text-gold-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Rights Centre</span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print guide &amp; checklist</span>
          </button>
        </div>

        {/* Header Card */}
        <header className="mt-5 rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-serif text-base font-bold text-gold-700">
              RIGHT {right.number}
            </span>
            <VerificationBadge
              status={right.verification_status}
              lastVerified={right.last_verified_at}
            />
          </div>

          <h1 className="mt-3 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            {pickLang(right.title, lang)}
          </h1>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-ink-500">
            {right.act_reference}
          </p>

          <p className="mt-4 text-base leading-relaxed text-ink-700">
            {pickLang(right.summary, lang)}
          </p>

          {right.slug === 'domestic-violence' && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-md border border-civic-red/30 bg-civic-red-soft p-4 text-sm text-civic-red"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong>Immediate safety first:</strong> If anyone is in physical danger
                right now, call Emergency <strong>112</strong> or Women Helpline{' '}
                <strong>181</strong> immediately.
              </p>
            </div>
          )}
        </header>

        {/* Body Sections */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Key Provisions */}
            <section className="civic-card p-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">
                Relevant Law &amp; Constitutional Provisions
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-700">
                {right.provisions.map((prov) => (
                  <li key={prov} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600"
                      aria-hidden="true"
                    />
                    <span>{prov}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Who it applies to & When relevant */}
            <section className="civic-card grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-gold-700">
                  Who It Applies To
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {pickLang(right.applies_to, lang)}
                </p>
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-gold-700">
                  When It May Be Relevant
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {pickLang(right.when_relevant, lang)}
                </p>
              </div>
            </section>

            {/* Practical Examples */}
            <section className="civic-card p-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">
                Practical Everyday Examples
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-700">
                {examples.map((ex) => (
                  <li
                    key={ex}
                    className="rounded-md border border-ivory-200 bg-ivory-50 px-4 py-3"
                  >
                    {ex}
                  </li>
                ))}
              </ul>
            </section>

            {/* Next Steps */}
            <section className="civic-card p-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">
                Possible Official Next Steps
              </h2>
              <ol className="mt-4 space-y-3 text-sm text-ink-700">
                {steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Right Sidebar: Interactive Checklist & Official Sources */}
          <aside className="space-y-6">
            <section className="civic-card border-t-2 border-t-gold-600 p-5">
              <h2 className="font-serif text-base font-bold text-navy-900">
                Useful Document Checklist
              </h2>
              <p className="mt-1 text-xs text-ink-500">
                Checkboxes stay strictly in your browser — nothing is uploaded or saved.
              </p>
              <ul className="mt-4 space-y-2.5">
                {docs.map((doc, idx) => {
                  const checked = Boolean(checkedDocs[idx]);
                  return (
                    <li key={doc}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        aria-pressed={checked}
                        className="flex w-full items-start gap-2.5 rounded px-1 py-1 text-left text-xs leading-snug text-ink-700 hover:bg-ivory-100"
                      >
                        {checked ? (
                          <CheckSquare
                            className="mt-0.5 h-4 w-4 shrink-0 text-civic-green-text"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="mt-0.5 h-4 w-4 shrink-0 text-ink-500"
                            aria-hidden="true"
                          />
                        )}
                        <span className={checked ? 'line-through opacity-75' : ''}>
                          {doc}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="civic-card p-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-ink-600">
                Official Government Sources
              </h2>
              <ul className="mt-3 space-y-3 text-xs">
                {sources.map((src) => (
                  <li key={src.id} className="border-b border-ivory-200 pb-2.5 last:border-0 last:pb-0">
                    <div className="font-semibold text-navy-900">{src.authority}</div>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-navy-700 hover:text-gold-700 hover:underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                    <div className="mt-0.5 text-[11px] text-ink-500">
                      Portal checked: {src.last_verified_at}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-md border border-navy-900/15 bg-navy-50 p-5">
              <h2 className="text-sm font-bold text-navy-900">Need Human Legal Support?</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-700">
                This guide provides general awareness only, not legal advice. Contact a
                qualified advocate or check official free legal aid authorities.
              </p>
              <Link to="/legal-aid" className="btn-primary mt-4 w-full text-xs">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Find Free Legal Aid</span>
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </article>
  );
}
