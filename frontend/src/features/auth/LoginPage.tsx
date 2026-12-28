import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../../lib/runtimeConfig';

type AuthMode = 'login' | 'register' | 'reset';

const ADMIN_ROLES = ['content_editor', 'verifier', 'security_admin', 'super_admin'];

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const securityPointsRaw: unknown = t('authPage.securityPoints', { returnObjects: true });
  const securityPoints = Array.isArray(securityPointsRaw)
    ? securityPointsRaw.filter((item): item is string => typeof item === 'string')
    : [];

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL) return;

    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'reset') {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/password-reset/request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        const body = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          setError(body.error ?? `Request failed (HTTP ${res.status}).`);
          return;
        }
        setSuccessMsg(body.message ?? 'Reset instructions processed.');
        return;
      }

      if (mode === 'register') {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const body = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(body.error ?? `Registration failed (HTTP ${res.status}).`);
          return;
        }
        setPassword('');
        setMode('login');
        setSuccessMsg(t('authPage.registerSuccess'));
        return;
      }

      const payload = totpCode.trim()
        ? { email: email.trim(), password, totp_code: totpCode.trim() }
        : { email: email.trim(), password };

      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as {
        user?: { id: string; email: string; roles: string[] };
        error?: string;
      };
      if (!res.ok || !body.user) {
        setError(body.error ?? `Sign-in failed (HTTP ${res.status}).`);
        return;
      }

      setPassword('');
      setTotpCode('');
      const isPrivileged = body.user.roles.some((r) => ADMIN_ROLES.includes(r));
      navigate(isPrivileged ? '/admin' : '/vault');
    } catch {
      setError(t('authPage.unreachableError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Civic Page Header */}
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10 sm:py-12">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('authPage.eyebrow')}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {t('authPage.title')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ivory-200">
            {t('authPage.subtitle')}
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-14">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12">
          {/* Auth Form Column */}
          <div className="lg:col-span-7">
            <div className="rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic sm:p-8">
              {/* Tabs */}
              <div
                role="tablist"
                aria-label={t('authPage.title')}
                className="flex flex-wrap gap-2 border-b border-ivory-200 pb-4"
              >
                {(
                  [
                    { key: 'login', label: t('authPage.tabLogin') },
                    { key: 'register', label: t('authPage.tabRegister') },
                    { key: 'reset', label: t('authPage.tabReset') },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(tab.key)}
                      className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-navy-900 text-white'
                          : 'border border-ivory-300 bg-ivory-50 text-ink-700 hover:bg-ivory-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Static Mode Notice */}
              {!API_BASE_URL && (
                <div
                  role="note"
                  className="mt-5 flex items-start gap-2.5 rounded-md border border-gold-200 bg-civic-amber-soft p-3.5 text-xs leading-relaxed text-civic-amber"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <strong className="font-bold">{t('authPage.staticNoticeTitle')}:</strong>{' '}
                    {t('authPage.staticNoticeBody')}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-md border border-civic-red/30 bg-civic-red-soft p-3.5 text-xs text-civic-red"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-md border border-civic-green/30 bg-civic-green-soft p-3.5 text-xs text-civic-green-text"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                  >
                    {t('authPage.emailLabel')}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('authPage.emailPlaceholder')}
                    className="mt-1.5 w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500"
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold uppercase tracking-wider text-ink-600"
                    >
                      {t('authPage.passwordLabel')}
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={mode === 'register' ? 10 : 8}
                        maxLength={128}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-md border border-ivory-300 bg-ivory-50 py-2.5 pl-3 pr-10 text-sm text-ink-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? t('authPage.hidePassword')
                            : t('authPage.showPassword')
                        }
                        className="absolute right-2.5 top-2.5 rounded p-0.5 text-ink-500 hover:text-navy-900"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {mode === 'register' && (
                      <p className="mt-1 text-[11px] text-ink-500">
                        {t('authPage.passwordHint')}
                      </p>
                    )}
                  </div>
                )}

                {mode === 'login' && (
                  <div>
                    <label
                      htmlFor="login-totp"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-600"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                      <span>{t('authPage.totpLabel')}</span>
                    </label>
                    <input
                      id="login-totp"
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      autoComplete="one-time-code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder={t('authPage.totpPlaceholder')}
                      className="mt-1.5 w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 py-2.5 font-mono text-sm tracking-widest text-ink-900 placeholder:text-ink-500"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !API_BASE_URL}
                  className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? t('authPage.submitting')
                    : mode === 'login'
                    ? t('authPage.submitLogin')
                    : mode === 'register'
                    ? t('authPage.submitRegister')
                    : t('authPage.submitReset')}
                </button>
              </form>
            </div>
          </div>

          {/* Right Sidebar: No Login Required + Security Summary */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="civic-card border-t-4 border-t-gold-600 p-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">
                {t('authPage.noLoginTitle')}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-700">
                {t('authPage.noLoginBody')}
              </p>
              <div className="mt-4 flex flex-col gap-2 text-sm">
                <Link
                  to="/rights"
                  className="inline-flex items-center justify-between rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2 font-semibold text-navy-900 hover:border-navy-700 hover:bg-navy-50"
                >
                  <span>{t('authPage.browseRights')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/legal-aid"
                  className="inline-flex items-center justify-between rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2 font-semibold text-navy-900 hover:border-navy-700 hover:bg-navy-50"
                >
                  <span>{t('authPage.openMap')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/navigator"
                  className="inline-flex items-center justify-between rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2 font-semibold text-navy-900 hover:border-navy-700 hover:bg-navy-50"
                >
                  <span>{t('authPage.openNavigator')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="civic-card p-6">
              <div className="flex items-center gap-2 text-navy-900">
                <ShieldCheck className="h-5 w-5 text-gold-700" aria-hidden="true" />
                <h2 className="font-serif text-base font-bold">
                  {t('authPage.securityNoteTitle')}
                </h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-700">
                {securityPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-900"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
