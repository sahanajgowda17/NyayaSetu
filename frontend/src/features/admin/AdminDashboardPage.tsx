import { useState, type FormEvent } from 'react';
import { ShieldCheck, Lock, LogOut, AlertTriangle, Database } from 'lucide-react';
import { API_BASE_URL } from '../../lib/runtimeConfig';

interface AdminUser {
  id: string;
  email: string;
  roles: string[];
}

interface AdminMetrics {
  totalRights: number;
  totalSources: number;
  verifiedOffices: number;
  pendingOffices: number;
  recentSecurityEvents: number;
}

export function AdminDashboardPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [user, setUser] = useState<AdminUser | null>(null);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL) {
      setError('No backend API URL (VITE_API_BASE_URL) is configured for this static deployment.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = totpCode.trim()
        ? { email, password, totp_code: totpCode.trim() }
        : { email, password };
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as { user?: AdminUser; error?: string };
      if (!res.ok || !body.user) {
        setError(body.error ?? `Sign-in failed (HTTP ${res.status})`);
        return;
      }
      setUser(body.user);
      setPassword('');
      setTotpCode('');

      const overviewRes = await fetch(`${API_BASE_URL}/api/v1/admin/overview`, {
        credentials: 'include',
      });
      if (overviewRes.ok) {
        const ov = (await overviewRes.json()) as { metrics: AdminMetrics };
        setMetrics(ov.metrics);
      }
    } catch {
      setError(
        `Cannot reach backend API at ${API_BASE_URL}. Start the Express backend and configure MONGODB_URI in backend/.env first.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      if (API_BASE_URL) {
        await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
          method: 'POST',
          credentials: 'include',
        });
      }
    } finally {
      setUser(null);
      setMetrics(null);
    }
  }

  return (
    <div>
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RBAC-Protected · Zero-PII Analytics</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            Authorized Admin Console
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ivory-200">
            Manage verified legal sources, office verification statuses, and redacted
            security events. Administrators can never automatically read citizens&apos;
            private Document Vault files.
          </p>
        </div>
      </section>

      <section className="civic-container py-12">
        {!user ? (
          <div className="mx-auto max-w-md rounded-md border-t-4 border-t-navy-900 bg-white p-6 shadow-civic sm:p-8">
            <h2 className="font-serif text-xl font-bold text-navy-900">
              Staff Sign-In
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              {API_BASE_URL ? (
                <>
                  Authenticates against <code>{API_BASE_URL}/api/v1/auth/login</code> using
                  HttpOnly SameSite=Strict session cookies and TOTP MFA.
                </>
              ) : (
                <>Static deployment mode — set <code>VITE_API_BASE_URL</code> to connect to your Express API.</>
              )}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-md border border-civic-red/30 bg-civic-red-soft p-3 text-xs text-civic-red"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
                >
                  Official Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-ivory-300 px-3 py-2 text-sm text-ink-900"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-ivory-300 px-3 py-2 text-sm text-ink-900"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-totp"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-600"
                >
                  Authenticator Code (MFA, if enrolled)
                </label>
                <input
                  id="admin-totp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit TOTP code"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  className="mt-1 w-full rounded-md border border-ivory-300 px-3 py-2 text-sm text-ink-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !API_BASE_URL}
                className="btn-primary w-full disabled:opacity-60"
              >
                {submitting ? 'Verifying…' : 'Sign In Securely'}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2 rounded border border-ivory-200 bg-ivory-50 p-3 text-xs text-ink-600">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
              <span>
                No hardcoded demo passwords exist. Seed your bootstrap admin via{' '}
                <code>backend/.env</code> and <code>npm run seed</code>.
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="civic-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic-green-text">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Authenticated Session</span>
                </div>
                <div className="mt-1 text-base font-bold text-navy-900">
                  {user.email}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {user.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-900"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary text-xs">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            {metrics && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  { label: 'Core Legal Rights', value: metrics.totalRights },
                  { label: 'Official Sources', value: metrics.totalSources },
                  { label: 'Verified Offices', value: metrics.verifiedOffices },
                  { label: 'Pending Verification', value: metrics.pendingOffices },
                  { label: 'Security Events', value: metrics.recentSecurityEvents },
                ].map((m) => (
                  <div key={m.label} className="civic-card border-t-2 border-t-navy-900 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      {m.label}
                    </div>
                    <div className="mt-1 font-serif text-2xl font-bold text-navy-900">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
