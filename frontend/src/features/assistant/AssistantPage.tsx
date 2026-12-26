import { useState, type FormEvent } from 'react';
import {
  Send,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Bot,
  Lock,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

interface SourceCitation {
  title: string;
  url: string;
  act_name: string;
  last_verified_at: string;
  relevance_score: number;
}

interface AskResponse {
  status: 'answered' | 'abstained' | 'urgent_escalation' | 'blocked_injection';
  predicted_topic: string;
  language: string;
  explanation: string;
  redacted_pii_types: string[];
  sources: SourceCitation[];
  suggested_checklist: string[];
  confidence_level: 'high' | 'medium' | 'low' | 'none';
  uncertainty_note: string | null;
  disclaimer: string;
}

const AI_API_BASE =
  (import.meta.env.VITE_AI_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:8000';

export function AssistantPage() {
  const { i18n } = useTranslation();
  const lang = (['en', 'kn', 'hi'].includes(i18n.resolvedLanguage ?? 'en')
    ? i18n.resolvedLanguage
    : 'en') as 'en' | 'kn' | 'hi';

  const [question, setQuestion] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AskResponse | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consent || !question.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch(`${AI_API_BASE}/v1/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          language: lang,
          consent_given: true,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { detail?: string };
        setError(body.detail ?? `AI service returned HTTP ${res.status}.`);
        return;
      }
      const data = (await res.json()) as AskResponse;
      setResponse(data);
    } catch {
      setError(
        `AI Legal Assistant service is not reachable at ${AI_API_BASE}. Start Qdrant (docker compose up -d qdrant) and FastAPI (uvicorn app.main:app --port 8000) after installing Python 3.12. In the meantime, browse verified guides directly in the Rights Awareness Centre.`
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RAG-Grounded · AI Privacy Firewall · EN / ಕನ್ನಡ / हिन्दी</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            AI Legal Assistant
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-ivory-200">
            Retrieves verified legal sources only, redacts sensitive IDs before
            processing, blocks prompt injection, and refuses to guess when evidence is
            insufficient.
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-3">
          {/* Query Column */}
          <div className="lg:col-span-2">
            <div className="rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic">
              <div className="mb-4 flex items-start gap-2.5 rounded-md border border-gold-200 bg-civic-amber-soft p-3 text-xs text-civic-amber">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  <strong>Privacy rule:</strong> Do <strong>not</strong> enter Aadhaar
                  numbers, PAN, bank account numbers, mobile numbers, or real names. Our
                  AI Privacy Firewall automatically redacts common IDs before retrieval.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="ai-question"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                  >
                    Ask a general legal awareness question ({lang.toUpperCase()})
                  </label>
                  <textarea
                    id="ai-question"
                    rows={4}
                    required
                    minLength={3}
                    maxLength={1500}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Example: How do I file an RTI if a government office hasn't replied to my application?"
                    className="mt-1.5 w-full rounded-md border border-ivory-300 bg-ivory-50 p-3 text-sm text-ink-900 placeholder:text-ink-500"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-ink-700">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-ivory-400 text-navy-900"
                  />
                  <span>
                    I understand this is informational guidance (not legal advice) and
                    consent to sending my redacted question to the NyayaSetu AI service.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={!consent || loading || question.trim().length < 3}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? 'Checking verified sources…' : 'Ask Assistant'}</span>
                </button>
              </form>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-md border border-gold-200 bg-civic-amber-soft p-5 text-sm text-civic-amber"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <strong className="font-bold">AI Service Offline</strong>
                    <p className="mt-1 text-xs leading-relaxed">{error}</p>
                    <Link
                      to="/rights"
                      className="mt-3 inline-block text-xs font-semibold text-navy-900 underline"
                    >
                      Open Rights Awareness Centre instead →
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {response && (
              <article className="mt-6 rounded-md border-t-4 border-t-gold-600 bg-white p-6 shadow-civic">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                    <Bot className="h-4 w-4 text-gold-700" aria-hidden="true" />
                    <span>Topic: {response.predicted_topic}</span>
                  </div>
                  <span className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-navy-900">
                    Confidence: {response.confidence_level}
                  </span>
                </div>

                {response.redacted_pii_types.length > 0 && (
                  <div className="mt-3 rounded border border-civic-green/25 bg-civic-green-soft px-3 py-2 text-xs text-civic-green-text">
                    <strong>Privacy Firewall:</strong> Automatically redacted{' '}
                    {response.redacted_pii_types.join(', ')} before retrieval.
                  </div>
                )}

                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-800">
                  {response.explanation}
                </p>

                {response.uncertainty_note && (
                  <p className="mt-3 text-xs italic text-ink-600">
                    {response.uncertainty_note}
                  </p>
                )}

                {response.suggested_checklist.length > 0 && (
                  <div className="mt-5 rounded-md border border-ivory-200 bg-ivory-50 p-4">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      General Document Checklist
                    </h2>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink-700">
                      {response.suggested_checklist.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {response.sources.length > 0 && (
                  <div className="mt-5 border-t border-ivory-200 pt-4">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-ink-600">
                      Verified Source Citations
                    </h2>
                    <ul className="mt-2 space-y-2 text-xs">
                      {response.sources.map((src) => (
                        <li
                          key={`${src.url}-${src.act_name}`}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-700 hover:underline"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                          <span className="text-ink-500">
                            Verified: {src.last_verified_at} · Score: {src.relevance_score}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-5 border-t border-ivory-200 pt-3 text-[11px] text-ink-500">
                  {response.disclaimer}
                </p>
              </article>
            )}
          </div>

          {/* Right Sidebar: How Privacy & RAG Work */}
          <aside className="space-y-4">
            <div className="civic-card p-5">
              <h2 className="font-serif text-base font-bold text-navy-900">
                Pipeline Safeguards
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-ink-700">
                <li>Explicit consent gate before sending query.</li>
                <li>AI Privacy Firewall redacts Aadhaar/PAN/phone/email.</li>
                <li>Prompt-injection &amp; vault-access attempts are blocked.</li>
                <li>Qdrant retrieves only verified public legal chunks.</li>
                <li>Low-confidence queries abstain and redirect to 15100/DLSA.</li>
              </ol>
            </div>

            <div className="civic-card p-5 text-xs leading-relaxed text-ink-600">
              <h2 className="font-bold uppercase tracking-wider text-navy-900">
                NLP &amp; Model Training
              </h2>
              <p className="mt-2">
                Includes reproducible training scripts for our multilingual topic
                classifier (EN/KN/HI), Indian PII NER firewall, and optional QLoRA
                citation adapter inside <code>ai-service/training/</code>. Zero private
                citizen documents are ever used as training data.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
