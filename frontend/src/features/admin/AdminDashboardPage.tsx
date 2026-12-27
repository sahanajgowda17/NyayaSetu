import { useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  Lock,
  LogOut,
  AlertTriangle,
  Database,
  CheckCircle2,
  ShieldAlert,
  KeyRound,
} from 'lucide-react';
import { API_BASE_URL } from '../../lib/runtimeConfig';

interface AdminUser {
  id: string;
  email: string;
  roles: string[];
  mfa_enabled?: boolean;
  mfa_enrollment_recommended?: boolean;
}

interface AdminMetrics {
  totalRights: number;
  totalSources: number;
  verifiedOffices: number;
  pendingOffices: number;
  recentSecurityEvents: number;
}

interface SecurityEventItem {
  _id: string;
  event_type: string;
  severity: string;
  route: string;
  ip_hash: string;
  note: string;
  createdAt?: string;
}

interface LegalAidOfficeRow {
  id: string;
  institution_type: string;
  name: { en: string };
  address: string | null;
  phone: string | null;
  verification_status: string;
  last_verified_at: string | null;
}

export function AdminDashboardPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [user, setUser] = useState<AdminUser | null>(null);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [events, setEvents] = useState<SecurityEventItem[]>([]);
  const [offices, setOffices] = useState<LegalAidOfficeRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Office verification editor state
  const [editingOfficeId, setEditingOfficeId] = useState<string | null>(null);
  const [verifyAddress, setVerifyAddress] = useState('');
  const [verifyPhone, setVerifyPhone] = useState('');
  const [verifyJustification, setVerifyJustification] = useState('');

  // MFA enrollment state
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaUri, setMfaUri] = useState<string | null>(null);
  const [mfaConfirmCode, setMfaConfirmCode] = useState('');

  async function loadAdminData(activeUser: AdminUser) {
    if (!API_BASE_URL) return;
    const [ovRes, officesRes] = await Promise.all([
      fetch(`${API_BASE_URL}/api/v1/admin/overview`, { credentials: 'include' }),
      fetch(`${API_BASE_URL}/api/v1/legal-aid`),
    ]);
    if (ovRes.ok) {
      const ov = (await ovRes.json()) as { metrics: AdminMetrics };
      setMetrics(ov.metrics);
    }
    if (officesRes.ok) {
      const off = (await officesRes.json()) as { data: LegalAidOfficeRow[] };
      setOffices(off.data);
    }
    if (
      activeUser.roles.includes('security_admin') ||
      activeUser.roles.includes('super_admin')
    ) {
      const evRes = await fetch(`${API_BASE_URL}/api/v1/admin/security-events`, {
        credentials: 'include',
      });
      if (evRes.ok) {
        const ev = (await evRes.json()) as { data: SecurityEventItem[] };
        setEvents(ev.data);
      }
    }
  }

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL) {
      setError('No backend API URL (VITE_API_BASE_URL) is configured for this static deployment.');
      return;
    }
    setError(null);
    setStatusMsg(null);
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
      await loadAdminData(body.user);
    } catch {
      setError(
        `Cannot reach backend API at ${API_BASE_URL}. Start the Express backend and configure MONGODB_URI in backend/.env first.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOffice(officeId: string) {
    if (!API_BASE_URL || !user) return;
    setError(null);
    setStatusMsg(null);
    const res = await fetch(`${API_BASE_URL}/api/v1/admin/legal-aid/${officeId}/verify`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        verification_status: 'verified',
        address: verifyAddress.trim() || null,
        phone: verifyPhone.trim() || null,
        justification: verifyJustification.trim(),
      }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(body.error ?? 'Verification update failed.');
      return;
    }
    setEditingOfficeId(null);
    setVerifyJustification('');
    setStatusMsg(`Marked ${officeId} as verified and recorded immutable audit log.`);
    await loadAdminData(user);
  }

  async function handleStartMfaEnroll() {
    if (!API_BASE_URL) return;
    setError(null);
    setStatusMsg(null);
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/mfa/enroll`, {
      method: 'POST',
      credentials: 'include',
    });
    const body = (await res.json()) as {
      secret?: string;
      otpauth_uri?: string;
      error?: string;
    };
    if (!res.ok || !body.secret) {
      setError(body.error ?? 'Unable to start MFA enrollment.');
      return;
    }
    setMfaSecret(body.secret);
    setMfaUri(body.otpauth_uri ?? null);
  }

  async function handleConfirmMfa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL || !user) return;
    setError(null);
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/mfa/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ totp_code: mfaConfirmCode.trim() }),
    });
    const body = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      setError(body.error ?? 'Invalid authenticator code.');
      return;
    }
    setUser({ ...user, mfa_enabled: true, mfa_enrollment_recommended: false });
    setMfaSecret(null);
    setMfaUri(null);
    setMfaConfirmCode('');
    setStatusMsg(body.message ?? 'TOTP MFA enabled.');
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
      setEvents([]);
      setOffices([]);
      setMfaSecret(null);
    }
  }

  const canVerify =
    user?.roles.includes('verifier') || user?.roles.includes('super_admin');
  const canViewSecurity =
    user?.roles.includes('security_admin') || user?.roles.includes('super_admin');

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
            Manage verified legal sources, office verification statuses, TOTP MFA, and
            redacted security events. Administrators can never automatically read
            citizens&apos; private Document Vault files.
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
          <div className="space-y-8">
            {error && (
              <div role="alert" className="rounded-md border border-civic-red/30 bg-civic-red-soft p-3 text-xs text-civic-red">
                {error}
              </div>
            )}
            {statusMsg && (
              <div role="status" className="rounded-md border border-civic-green/30 bg-civic-green-soft p-3 text-xs text-civic-green-text">
                {statusMsg}
              </div>
            )}

            {/* Session Summary */}
            <div className="civic-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic-green-text">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Authenticated Session</span>
                </div>
                <div className="mt-1 text-base font-bold text-navy-900">{user.email}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {user.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-sm bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-900"
                    >
                      {role}
                    </span>
                  ))}
                  <span
                    className={`rounded-sm px-2 py-0.5 text-[11px] font-semibold ${
                      user.mfa_enabled
                        ? 'bg-civic-green-soft text-civic-green-text'
                        : 'bg-civic-amber-soft text-civic-amber'
                    }`}
                  >
                    {user.mfa_enabled ? 'MFA Enabled' : 'MFA Not Enrolled'}
                  </span>
                </div>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary text-xs">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Aggregate Zero-PII Metrics */}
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

            {/* TOTP MFA Enrollment Panel */}
            {!user.mfa_enabled && (
              <div className="civic-card border-t-4 border-t-gold-600 p-6">
                <div className="flex items-center gap-2 text-navy-900">
                  <KeyRound className="h-5 w-5 text-gold-700" aria-hidden="true" />
                  <h2 className="font-serif text-lg font-bold">
                    Enroll TOTP Multi-Factor Authentication
                  </h2>
                </div>
                <p className="mt-1 text-xs text-ink-600">
                  MFA is strongly recommended (and enforced in production) for privileged admin roles.
                </p>

                {!mfaSecret ? (
                  <button
                    type="button"
                    onClick={() => void handleStartMfaEnroll()}
                    className="btn-primary mt-4 text-xs"
                  >
                    Generate Authenticator Secret
                  </button>
                ) : (
                  <form onSubmit={(e) => void handleConfirmMfa(e)} className="mt-4 space-y-3 text-xs">
                    <div className="rounded bg-ivory-50 p-3 font-mono">
                      <div><strong>Base32 Secret:</strong> {mfaSecret}</div>
                      {mfaUri && <div className="mt-1 break-all text-[11px] text-ink-600">{mfaUri}</div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit code"
                        value={mfaConfirmCode}
                        onChange={(e) => setMfaConfirmCode(e.target.value)}
                        className="rounded-md border border-ivory-300 px-3 py-2 text-sm"
                      />
                      <button type="submit" className="btn-primary text-xs">
                        Verify &amp; Enable MFA
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Legal Aid Verification Queue */}
            {canVerify && offices.length > 0 && (
              <div className="civic-card p-6">
                <div className="flex items-center gap-2 text-navy-900">
                  <CheckCircle2 className="h-5 w-5 text-civic-green-text" aria-hidden="true" />
                  <h2 className="font-serif text-lg font-bold">
                    Legal Aid Office Verification Queue
                  </h2>
                </div>
                <div className="mt-4 divide-y divide-ivory-200">
                  {offices.map((office) => (
                    <div key={office.id} className="py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <div className="font-semibold text-navy-900">{office.name.en}</div>
                          <div className="text-xs text-ink-500">
                            {office.institution_type} · Status: <strong>{office.verification_status}</strong>
                            {office.last_verified_at ? ` · Verified ${office.last_verified_at}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOfficeId(office.id);
                            setVerifyAddress(office.address ?? '');
                            setVerifyPhone(office.phone ?? '');
                            setVerifyJustification('');
                          }}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Verify / Update
                        </button>
                      </div>

                      {editingOfficeId === office.id && (
                        <div className="mt-3 grid gap-2 rounded-md bg-ivory-50 p-3 text-xs sm:grid-cols-3">
                          <input
                            placeholder="Verified address"
                            value={verifyAddress}
                            onChange={(e) => setVerifyAddress(e.target.value)}
                            className="rounded border border-ivory-300 px-2 py-1.5"
                          />
                          <input
                            placeholder="Verified phone"
                            value={verifyPhone}
                            onChange={(e) => setVerifyPhone(e.target.value)}
                            className="rounded border border-ivory-300 px-2 py-1.5"
                          />
                          <input
                            placeholder="Source justification (min 5 chars)"
                            value={verifyJustification}
                            onChange={(e) => setVerifyJustification(e.target.value)}
                            className="rounded border border-ivory-300 px-2 py-1.5"
                          />
                          <div className="flex gap-2 sm:col-span-3">
                            <button
                              type="button"
                              disabled={verifyJustification.trim().length < 5}
                              onClick={() => void handleVerifyOffice(office.id)}
                              className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
                            >
                              Save Verified Record
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOfficeId(null)}
                              className="btn-secondary px-3 py-1.5 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Redacted Security Events Table */}
            {canViewSecurity && (
              <div className="civic-card p-6">
                <div className="flex items-center gap-2 text-navy-900">
                  <ShieldAlert className="h-5 w-5 text-civic-red" aria-hidden="true" />
                  <h2 className="font-serif text-lg font-bold">
                    Recent Redacted Security Events
                  </h2>
                </div>
                {events.length === 0 ? (
                  <p className="mt-3 text-xs text-ink-500">No security events recorded yet.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-ivory-300 bg-navy-900 text-ivory-100">
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Severity</th>
                          <th className="px-3 py-2">Route</th>
                          <th className="px-3 py-2">IP Hash</th>
                          <th className="px-3 py-2">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ivory-200">
                        {events.map((ev) => (
                          <tr key={ev._id}>
                            <td className="px-3 py-2 font-semibold">{ev.event_type}</td>
                            <td className="px-3 py-2 uppercase">{ev.severity}</td>
                            <td className="px-3 py-2 font-mono">{ev.route}</td>
                            <td className="px-3 py-2 font-mono">{ev.ip_hash}</td>
                            <td className="px-3 py-2 text-ink-600">{ev.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
