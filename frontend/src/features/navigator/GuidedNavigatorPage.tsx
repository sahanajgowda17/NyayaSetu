import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  CheckSquare,
  Square,
  ExternalLink,
  Printer,
  PhoneCall,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLegalKnowledge } from '../../hooks/useLegalKnowledge';
import { pickLang, pickLangList } from '../../types/legal';
import { LoadingPanel, ErrorPanel } from '../../components/common/StatusUI';

const STEP_LABELS = [
  'Category',
  'Context',
  'Relevant Rights',
  'Explanation',
  'Checklist',
  'District',
  'Legal Aid',
  'Next Steps',
];

export function GuidedNavigatorPage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  const { data, loading, error } = useLegalKnowledge();

  const [step, setStep] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no' | 'unsure'>>({});
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [selectedDistrict, setSelectedDistrict] = useState<string>('KA-BLR-U');

  const category = useMemo(
    () => data?.categories.find((c) => c.id === selectedCategoryId),
    [data, selectedCategoryId]
  );

  const matchedRights = useMemo(() => {
    if (!data || !category) return [];
    return category.right_slugs
      .map((slug) => data.rights.find((r) => r.slug === slug))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, [data, category]);

  const checklistItems = useMemo(() => {
    const items = new Set<string>();
    matchedRights.forEach((right) => {
      pickLangList(right.documents, lang).forEach((doc) => items.add(doc));
    });
    return Array.from(items);
  }, [matchedRights, lang]);

  const matchingOffices = useMemo(() => {
    if (!data) return [];
    return data.offices.filter(
      (office) =>
        office.district_code === 'ALL' || office.district_code === selectedDistrict
    );
  }, [data, selectedDistrict]);

  const isImmediateDanger =
    category?.urgent_safety_flag && answers['q_immediate_danger'] === 'yes';

  function resetWizard() {
    setStep(1);
    setSelectedCategoryId('');
    setAnswers({});
    setCheckedDocs({});
    setSelectedDistrict('KA-BLR-U');
  }

  return (
    <div>
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            Anonymous · Zero-Login · Non-Binding Guidance
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Guided Legal Help Navigator
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-ivory-200">
            Walk through 8 simple steps to see potentially relevant rights, general
            documents, and official legal aid offices — without entering your name,
            phone number, or private case details.
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        {loading && <LoadingPanel label="Loading guided navigator…" />}
        {error && <ErrorPanel message={error} />}

        {data && (
          <div className="mx-auto max-w-4xl">
            {/* Step Progress Indicator */}
            <nav aria-label="Navigator progress" className="mb-6 print:hidden">
              <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {STEP_LABELS.map((label, idx) => {
                  const num = idx + 1;
                  const active = step === num;
                  const done = step > num;
                  return (
                    <li
                      key={label}
                      className={`rounded-sm border px-2 py-1.5 text-center text-[11px] font-semibold ${
                        active
                          ? 'border-navy-900 bg-navy-900 text-white'
                          : done
                          ? 'border-civic-green/30 bg-civic-green-soft text-civic-green-text'
                          : 'border-ivory-300 bg-white text-ink-500'
                      }`}
                    >
                      <div className="text-[10px] opacity-80">Step {num}</div>
                      <div className="truncate">{label}</div>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* Immediate Danger Alert */}
            {isImmediateDanger && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-md border border-civic-red/40 bg-civic-red-soft p-4 text-sm text-civic-red"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <strong className="block font-bold">
                    Immediate Safety Priority
                  </strong>
                  If anyone is in physical danger right now, please step away from this
                  website and call Emergency <strong>112</strong> or Women Helpline{' '}
                  <strong>181</strong> immediately.
                </div>
              </div>
            )}

            {/* Main Wizard Card */}
            <div className="rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic sm:p-8">
              {/* STEP 1: Category */}
              {step === 1 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    1. What general issue would you like to understand?
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    Select one broad category. Do not type personal details or names.
                  </p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {data.categories.map((cat) => {
                      const selected = selectedCategoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategoryId(cat.id)}
                          aria-pressed={selected}
                          className={`rounded-md border p-4 text-left text-sm font-semibold transition-colors ${
                            selected
                              ? 'border-navy-900 bg-navy-50 text-navy-900 ring-1 ring-navy-900'
                              : 'border-ivory-300 bg-ivory-50 text-ink-900 hover:border-navy-700'
                          }`}
                        >
                          {pickLang(cat.label, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: General Non-Sensitive Questions */}
              {step === 2 && category && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    2. A few general context questions
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    These answers remain only in your browser tab to tailor your checklist.
                  </p>
                  <div className="mt-5 space-y-5">
                    {category.questions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-md border border-ivory-200 bg-ivory-50 p-4"
                      >
                        <p className="text-sm font-semibold text-navy-900">
                          {pickLang(q.prompt, lang)}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(['yes', 'no', 'unsure'] as const).map((opt) => {
                            const selected = answers[q.id] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                }
                                aria-pressed={selected}
                                className={`rounded border px-4 py-1.5 text-xs font-semibold capitalize ${
                                  selected
                                    ? 'border-navy-900 bg-navy-900 text-white'
                                    : 'border-ivory-300 bg-white text-ink-700 hover:bg-ivory-100'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: Potentially Relevant Rights */}
              {step === 3 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    3. Potentially Relevant Rights &amp; Laws
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    Based on your broad topic, the following areas <em>may</em> be relevant.
                    Confirm applicability with a qualified legal aid authority.
                  </p>
                  <div className="mt-5 space-y-4">
                    {matchedRights.map((r) => (
                      <div
                        key={r.slug}
                        className="rounded-md border border-ivory-300 bg-ivory-50 p-4"
                      >
                        <div className="text-xs font-semibold text-gold-700">
                          {r.act_reference}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-navy-900">
                          {pickLang(r.title, lang)}
                        </h3>
                        <Link
                          to={`/rights/${r.slug}`}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline"
                        >
                          <span>Open full rights page</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4: Simple Explanation */}
              {step === 4 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    4. Simple-Language Explanation
                  </h2>
                  <div className="mt-5 space-y-5">
                    {matchedRights.map((r) => (
                      <div key={r.slug} className="border-l-4 border-gold-600 pl-4">
                        <h3 className="text-base font-bold text-navy-900">
                          {pickLang(r.title, lang)}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-700">
                          {pickLang(r.summary, lang)}
                        </p>
                        <p className="mt-2 text-xs text-ink-600">
                          <strong>When it applies:</strong> {pickLang(r.when_relevant, lang)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: Document Checklist */}
              {step === 5 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    5. General Document Checklist
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    Documents that are commonly useful when seeking official guidance. Do
                    not upload them here.
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {checklistItems.map((doc) => {
                      const checked = Boolean(checkedDocs[doc]);
                      return (
                        <li key={doc}>
                          <button
                            type="button"
                            onClick={() =>
                              setCheckedDocs((prev) => ({ ...prev, [doc]: !prev[doc] }))
                            }
                            aria-pressed={checked}
                            className="flex w-full items-start gap-2.5 rounded-md border border-ivory-200 bg-ivory-50 px-3.5 py-2.5 text-left text-sm text-ink-800 hover:bg-ivory-100"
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
                </div>
              )}

              {/* STEP 6: District Selection */}
              {step === 6 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    6. Select Your District (Karnataka)
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    Used solely to filter matching statutory legal aid authorities.
                  </p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {data.districts.map((dist) => {
                      const active = selectedDistrict === dist.code;
                      return (
                        <button
                          key={dist.code}
                          type="button"
                          onClick={() => setSelectedDistrict(dist.code)}
                          aria-pressed={active}
                          className={`rounded-md border p-4 text-left text-sm font-semibold ${
                            active
                              ? 'border-navy-900 bg-navy-50 text-navy-900 ring-1 ring-navy-900'
                              : 'border-ivory-300 bg-ivory-50 text-ink-900 hover:border-navy-700'
                          }`}
                        >
                          <div>{pickLang(dist.name, lang)}</div>
                          <div className="mt-0.5 text-xs font-normal text-ink-500">
                            {pickLang(dist.state_name, lang)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 7: Relevant Legal Aid Contacts */}
              {step === 7 && (
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    7. Relevant Legal Aid Authorities
                  </h2>
                  <p className="mt-1 text-sm text-ink-600">
                    Office addresses and phone lines awaiting verification are clearly
                    flagged below.
                  </p>
                  <div className="mt-5 space-y-3">
                    {matchingOffices.map((office) => {
                      const src = data.sources.find((s) => s.id === office.source_id);
                      return (
                        <div
                          key={office.id}
                          className="rounded-md border border-ivory-300 bg-ivory-50 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-navy-900">
                              {pickLang(office.name, lang)}
                            </h3>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-navy-900">
                              <PhoneCall className="h-3 w-3 text-gold-700" aria-hidden="true" />
                              <span>{office.helpline ?? 'Verify'}</span>
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink-600">
                            {pickLang(office.verification_note, lang)}
                          </p>
                          {src && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline"
                            >
                              <span>Open {src.authority}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 8: Official Next Steps & Disclaimer */}
              {step === 8 && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-xl font-bold text-navy-900">
                      8. Official Next-Step Summary
                    </h2>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="btn-secondary px-3.5 py-2 text-xs print:hidden"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Print summary</span>
                    </button>
                  </div>

                  <div className="mt-5 space-y-4">
                    {matchedRights.map((r) => (
                      <div key={r.slug} className="rounded-md border border-ivory-200 p-4">
                        <h3 className="text-sm font-bold text-navy-900">
                          {pickLang(r.title, lang)}
                        </h3>
                        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-ink-700 sm:text-sm">
                          {pickLangList(r.next_steps, lang).map((ns) => (
                            <li key={ns}>{ns}</li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 rounded-md border border-gold-200 bg-civic-amber-soft p-4 text-xs leading-relaxed text-civic-amber">
                    <strong>Important Disclaimer:</strong> This navigator offers
                    informational guidance only. It does <strong>not</strong> declare you
                    legally eligible for free legal aid, does <strong>not</strong> promise
                    any legal outcome, and does <strong>not</strong> replace a qualified
                    advocate or competent Legal Services Authority.
                  </div>
                </div>
              )}

              {/* Wizard Footer Buttons */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-5 print:hidden">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetWizard}
                    className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-semibold text-ink-600 hover:bg-ivory-200 hover:text-ink-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Start Over</span>
                  </button>
                </div>

                {step < 8 ? (
                  <button
                    type="button"
                    disabled={step === 1 && !selectedCategoryId}
                    onClick={() => setStep((s) => Math.min(8, s + 1))}
                    className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <Link to="/legal-aid" className="btn-gold">
                    <span>Open Full Directory</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
