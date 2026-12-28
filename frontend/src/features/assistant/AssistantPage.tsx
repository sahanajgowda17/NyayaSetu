import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Send,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Bot,
  Lock,
  Mic,
  MicOff,
  Volume2,
  Square,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AI_API_BASE_URL } from '../../lib/runtimeConfig';
import { loadLegalKnowledge } from '../../lib/dataClient';
import { answerLocallyFromVerifiedGuides } from '../../lib/localAssistant';

interface SourceCitation {
  title: string;
  url: string;
  act_name: string;
  last_verified_at: string;
  relevance_score: number;
}

interface AskResponse {
  status: 'answered' | 'abstained' | 'urgent_escalation' | 'blocked_injection';
  generation_mode?: 'llm_grounded' | 'retrieval_fallback' | 'local_verified_lookup' | 'none';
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

interface MinimalSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => MinimalSpeechRecognition;

const VOICE_LANG_MAP: Record<'en' | 'kn' | 'hi', string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};

export function AssistantPage() {
  const { t, i18n } = useTranslation();
  const lang = (['en', 'kn', 'hi'].includes(i18n.resolvedLanguage ?? 'en')
    ? i18n.resolvedLanguage
    : 'en') as 'en' | 'kn' | 'hi';

  const [question, setQuestion] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AskResponse | null>(null);

  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  function getSpeechCtor(): SpeechRecognitionCtor | null {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }

  function handleToggleVoiceInput() {
    setVoiceError(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setVoiceError(t('assistantPage.voice.unsupported'));
      return;
    }

    const recognition = new Ctor();
    recognition.lang = VOICE_LANG_MAP[lang];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onerror = () => {
      setVoiceError(t('assistantPage.voice.micError'));
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function handleToggleSpeak(text: string) {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = VOICE_LANG_MAP[lang];
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consent || !question.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    if (!AI_API_BASE_URL) {
      // Honest client-side verified-guide lookup (no localhost leak, no fabricated AI text)
      try {
        const bundle = await loadLegalKnowledge();
        const localRes = answerLocallyFromVerifiedGuides(
          question.trim(),
          lang,
          bundle.rights,
          bundle.sources
        );
        setResponse(localRes);
      } catch {
        setError('Unable to load verified legal guides for local search.');
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await fetch(`${AI_API_BASE_URL}/v1/ask`, {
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
        `AI Legal Assistant service is not reachable at ${AI_API_BASE_URL}. Start Qdrant and FastAPI, or check CORS_ORIGINS.`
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
            <span>{t('assistantPage.eyebrow')}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {t('assistantPage.title')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-ivory-200">
            {t('assistantPage.subtitle')}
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
                <p>{t('assistantPage.privacyRule')}</p>
              </div>

              {!AI_API_BASE_URL && (
                <div className="mb-4 flex items-start gap-2.5 rounded-md border border-navy-200 bg-navy-50 p-3 text-xs text-navy-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                  <p>
                    <strong>Local Verified Guide Mode:</strong> This static deployment runs the
                    client-side Privacy Firewall and matches your question directly against our 12
                    verified source-linked legal guides inside your browser — zero data leaves your
                    device and no external LLM is called.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="ai-question"
                      className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                    >
                      {t('assistantPage.questionLabel')} ({VOICE_LANG_MAP[lang]})
                    </label>
                    <button
                      type="button"
                      onClick={handleToggleVoiceInput}
                      aria-pressed={listening}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        listening
                          ? 'border-civic-red bg-civic-red-soft text-civic-red'
                          : 'border-navy-900/25 bg-navy-50 text-navy-900 hover:bg-navy-100'
                      }`}
                    >
                      {listening ? (
                        <>
                          <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('assistantPage.voice.stopListening')}</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('assistantPage.voice.speakBtn')}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {listening && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="mt-2 rounded bg-civic-green-soft px-3 py-1.5 text-xs font-medium text-civic-green-text"
                    >
                      {t('assistantPage.voice.listening')}
                    </p>
                  )}

                  {voiceError && (
                    <p
                      role="alert"
                      className="mt-2 rounded bg-civic-amber-soft px-3 py-1.5 text-xs text-civic-amber"
                    >
                      {voiceError}
                    </p>
                  )}

                  <textarea
                    id="ai-question"
                    rows={4}
                    required
                    minLength={3}
                    maxLength={1500}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={t('assistantPage.placeholder')}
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
                  <span>{t('assistantPage.consentText')}</span>
                </label>

                <button
                  type="submit"
                  disabled={!consent || loading || question.trim().length < 3}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {loading ? t('assistantPage.submitting') : t('assistantPage.submit')}
                  </span>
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
                    <strong className="font-bold">{t('assistantPage.offlineTitle')}</strong>
                    <p className="mt-1 text-xs leading-relaxed">{error}</p>
                    <Link
                      to="/rights"
                      className="mt-3 inline-block text-xs font-semibold text-navy-900 underline"
                    >
                      {t('assistantPage.openRightsInstead')}
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {response && (
              <article
                className={`mt-6 rounded-md border-t-4 bg-white p-6 shadow-civic ${
                  response.status === 'urgent_escalation'
                    ? 'border-t-civic-red ring-1 ring-civic-red/30'
                    : response.status === 'blocked_injection'
                    ? 'border-t-civic-red'
                    : response.status === 'abstained'
                    ? 'border-t-civic-amber'
                    : 'border-t-gold-600'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                    <Bot className="h-4 w-4 text-gold-700" aria-hidden="true" />
                    <span>
                      {response.status === 'urgent_escalation'
                        ? 'Urgent Safety Escalation (112 / 181 / 15100)'
                        : response.status === 'blocked_injection'
                        ? 'Blocked by AI Privacy Firewall'
                        : response.status === 'abstained'
                        ? 'Insufficient Verified Evidence (Abstained)'
                        : `Topic: ${response.predicted_topic}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleSpeak(`${response.explanation}. ${response.disclaimer}`)
                      }
                      className="inline-flex items-center gap-1 rounded border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-ivory-200"
                    >
                      {speaking ? (
                        <>
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>{t('assistantPage.voice.stopSpeaking')}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('assistantPage.voice.readAloud')}</span>
                        </>
                      )}
                    </button>
                    {response.generation_mode === 'local_verified_lookup' && (
                      <span className="rounded-sm bg-gold-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-navy-900">
                        Local Verified Guide
                      </span>
                    )}
                    <span className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-navy-900">
                      Confidence: {response.confidence_level}
                    </span>
                  </div>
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

          {/* Right Sidebar */}
          <aside className="space-y-4">
            <div className="civic-card p-5">
              <h2 className="font-serif text-base font-bold text-navy-900">
                {t('assistantPage.safeguardsTitle')}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-ink-700">
                <li>Voice input runs directly in your browser ({VOICE_LANG_MAP[lang]}).</li>
                <li>Explicit consent gate before sending text query.</li>
                <li>AI Privacy Firewall redacts Aadhaar/PAN/phone/email.</li>
                <li>Prompt-injection &amp; vault-access attempts are blocked.</li>
                <li>Qdrant retrieves only verified public legal chunks.</li>
                <li>Low-confidence queries abstain and redirect to 15100/DLSA.</li>
              </ol>
            </div>

            <div className="civic-card p-5 text-xs leading-relaxed text-ink-600">
              <h2 className="font-bold uppercase tracking-wider text-navy-900">
                {t('assistantPage.nlpTitle')}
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
