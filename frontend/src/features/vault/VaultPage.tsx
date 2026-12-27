import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  Share2,
  Upload,
  Download,
  Trash2,
  LogOut,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../../lib/runtimeConfig';

const VAULT_CATEGORIES = [
  { id: 'identity', label: 'Identity Documents', desc: 'Keep copies off public chats.' },
  { id: 'education', label: 'Educational Documents', desc: 'Marksheets, degree & transfer certificates.' },
  { id: 'employment', label: 'Employment Documents', desc: 'Offer letters, pay slips, termination notices.' },
  { id: 'property', label: 'Property Documents', desc: 'Registered deeds, RTC/Pahani, EC extracts.' },
  { id: 'legal', label: 'Legal Documents', desc: 'Court notices, RTI filings, acknowledgments.' },
  { id: 'financial', label: 'Financial Documents', desc: 'Receipts, invoices, warranty proofs.' },
  { id: 'other', label: 'Other Personal Records', desc: 'Categorized privately under your account.' },
] as const;

const MAGIC_CHECKS = [
  { mime: 'application/pdf', label: 'PDF', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { mime: 'image/png', label: 'PNG', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/jpeg', label: 'JPEG', bytes: [0xff, 0xd8, 0xff] },
];

const MAX_BYTES = 5 * 1024 * 1024;

interface LocalCheckResult {
  filename: string;
  sizeBytes: number;
  status: 'accepted' | 'rejected';
  message: string;
}

interface VaultDoc {
  _id: string;
  category: string;
  display_name: string;
  mime_type: string;
  byte_size: number;
  scan_status: 'pending' | 'clean' | 'quarantined';
  createdAt?: string;
}

export function VaultPage() {
  const { t } = useTranslation();
  const [checkResult, setCheckResult] = useState<LocalCheckResult | null>(null);

  // Authenticated Vault API state (only active when backend API_BASE_URL is configured)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [signedInUser, setSignedInUser] = useState<{ email: string } | null>(null);
  const [docs, setDocs] = useState<VaultDoc[]>([]);
  const [apiMsg, setApiMsg] = useState<string | null>(null);
  const [apiErr, setApiErr] = useState<string | null>(null);
  const [uploadCategory, setUploadCategory] = useState<string>('legal');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [shareOutput, setShareOutput] = useState<{ token: string; expiresAt: string } | null>(null);

  async function refreshDocs() {
    if (!API_BASE_URL) return;
    const res = await fetch(`${API_BASE_URL}/api/v1/vault/documents`, {
      credentials: 'include',
    });
    if (res.ok) {
      const json = (await res.json()) as { data: VaultDoc[] };
      setDocs(json.data);
    }
  }

  async function handleAuthSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL) return;
    setApiErr(null);
    setApiMsg(null);

    const endpoint = authMode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
    const payload =
      authMode === 'login' && totpCode.trim()
        ? { email, password, totp_code: totpCode.trim() }
        : { email, password };

    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { user?: { email: string }; error?: string };
      if (!res.ok) {
        setApiErr(json.error ?? `Request failed (HTTP ${res.status}).`);
        return;
      }
      if (authMode === 'register') {
        setApiMsg('Account registered securely. Sign in now to access your private vault.');
        setAuthMode('login');
        return;
      }
      setSignedInUser(json.user ?? { email });
      setPassword('');
      setTotpCode('');
      await refreshDocs();
    } catch {
      setApiErr(`Cannot reach backend API at ${API_BASE_URL}.`);
    }
  }

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!API_BASE_URL || !uploadFile) return;
    setApiErr(null);
    setApiMsg(null);

    const fd = new FormData();
    fd.append('category', uploadCategory);
    fd.append('file', uploadFile);

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/vault/documents/upload`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const json = (await res.json()) as { error?: string; data?: VaultDoc };
      if (!res.ok) {
        setApiErr(json.error ?? `Upload rejected (HTTP ${res.status}).`);
        return;
      }
      setApiMsg(`Encrypted & uploaded ${json.data?.display_name ?? ''} (scan: ${json.data?.scan_status}).`);
      setUploadFile(null);
      await refreshDocs();
    } catch {
      setApiErr('Upload failed — verify backend API and private object storage are running.');
    }
  }

  async function handleShare(docId: string) {
    if (!API_BASE_URL) return;
    setApiErr(null);
    setShareOutput(null);
    const res = await fetch(`${API_BASE_URL}/api/v1/vault/documents/${docId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        recipient_label: 'Authorized Legal Aid Counsel',
        purpose: 'Review uploaded document for guidance',
        expires_in_hours: 24,
        can_view: true,
        can_download: false,
      }),
    });
    const json = (await res.json()) as {
      share_token?: string;
      expires_at?: string;
      error?: string;
    };
    if (!res.ok || !json.share_token) {
      setApiErr(json.error ?? 'Could not create share link (document must be scanned clean).');
      return;
    }
    setShareOutput({ token: json.share_token, expiresAt: json.expires_at ?? '' });
  }

  async function handleDelete(docId: string) {
    if (!API_BASE_URL) return;
    setApiErr(null);
    const res = await fetch(`${API_BASE_URL}/api/v1/vault/documents/${docId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) {
      setApiErr('Delete failed.');
      return;
    }
    setApiMsg('Document deleted, key shredded, and active share links revoked.');
    await refreshDocs();
  }

  async function handleLogout() {
    if (API_BASE_URL) {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => undefined);
    }
    setSignedInUser(null);
    setDocs([]);
    setShareOutput(null);
  }

  async function handleLocalInspect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_BYTES) {
      setCheckResult({
        filename: file.name,
        sizeBytes: file.size,
        status: 'rejected',
        message: 'Exceeds the 5 MB vault file size limit.',
      });
      return;
    }

    const buf = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const matched = MAGIC_CHECKS.find((spec) =>
      spec.bytes.every((byte, idx) => buf[idx] === byte)
    );

    if (!matched) {
      setCheckResult({
        filename: file.name,
        sizeBytes: file.size,
        status: 'rejected',
        message:
          'Rejected by magic-byte inspection: leading file bytes do not match a valid PDF, PNG, or JPEG header.',
      });
      return;
    }

    if (file.type && file.type !== matched.mime) {
      setCheckResult({
        filename: file.name,
        sizeBytes: file.size,
        status: 'rejected',
        message: `MIME mismatch: declared "${file.type}", but header bytes match ${matched.label}.`,
      });
      return;
    }

    setCheckResult({
      filename: file.name,
      sizeBytes: file.size,
      status: 'accepted',
      message: `Verified ${matched.label} signature (${(file.size / 1024).toFixed(1)} KB). Checked locally only — nothing was uploaded.`,
    });
  }

  return (
    <div>
      <section className="border-b border-ivory-300 bg-navy-900 text-white">
        <div className="civic-container py-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('vaultPage.eyebrow')}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
            {t('vaultPage.title')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-ivory-200">{t('vaultPage.subtitle')}</p>
        </div>
      </section>

      <section className="civic-container space-y-8 py-10 sm:py-12">
        {/* Live Authenticated Vault Panel (only active when backend API_BASE_URL is configured) */}
        {!API_BASE_URL ? (
          <div className="rounded-md border border-gold-200 bg-civic-amber-soft p-4 text-xs text-civic-amber sm:text-sm">
            <strong>Static Deployment Mode:</strong> No backend API URL (<code>VITE_API_BASE_URL</code>) is configured on this GitHub Pages host, so cloud upload/download is disabled instead of calling localhost. You can still test local file-signature validation below without uploading anything.
          </div>
        ) : (
          <div className="civic-card border-t-4 border-t-navy-900 p-6">
            {!signedInUser ? (
              <div className="max-w-md">
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  {authMode === 'login' ? 'Sign In to Your Private Vault' : 'Create Citizen Vault Account'}
                </h2>
                <p className="mt-1 text-xs text-ink-600">
                  Optional account using HttpOnly cookies and AES-256-GCM envelope encryption.
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={authMode === 'login' ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={authMode === 'register' ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
                  >
                    Register
                  </button>
                </div>

                {apiErr && <p role="alert" className="mt-3 text-xs text-civic-red">{apiErr}</p>}
                {apiMsg && <p role="status" className="mt-3 text-xs text-civic-green-text">{apiMsg}</p>}

                <form onSubmit={(e) => void handleAuthSubmit(e)} className="mt-4 space-y-3">
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-ivory-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={authMode === 'register' ? 10 : 8}
                    placeholder={authMode === 'register' ? 'Password (min 10 chars)' : 'Password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-ivory-300 px-3 py-2 text-sm"
                  />
                  {authMode === 'login' && (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit TOTP MFA code (if enabled)"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="w-full rounded-md border border-ivory-300 px-3 py-2 text-sm"
                    />
                  )}
                  <button type="submit" className="btn-primary w-full text-xs">
                    {authMode === 'login' ? 'Sign In' : 'Create Vault Account'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 pb-4">
                  <div>
                    <div className="text-xs font-semibold text-civic-green-text">Authenticated Vault Session</div>
                    <div className="text-base font-bold text-navy-900">{signedInUser.email}</div>
                  </div>
                  <button type="button" onClick={() => void handleLogout()} className="btn-secondary text-xs">
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>

                {apiErr && <p role="alert" className="rounded bg-civic-red-soft p-3 text-xs text-civic-red">{apiErr}</p>}
                {apiMsg && <p role="status" className="rounded bg-civic-green-soft p-3 text-xs text-civic-green-text">{apiMsg}</p>}
                {shareOutput && (
                  <div className="rounded border border-gold-200 bg-civic-amber-soft p-3 text-xs text-civic-amber">
                    <strong>One-Time Share Link (expires {new Date(shareOutput.expiresAt).toLocaleString()}):</strong>
                    <div className="mt-1 break-all font-mono">
                      {`${API_BASE_URL}/api/v1/vault/shares/${shareOutput.token}`}
                    </div>
                  </div>
                )}

                <form onSubmit={(e) => void handleUpload(e)} className="flex flex-wrap items-end gap-3 rounded-md bg-ivory-50 p-4">
                  <div>
                    <label htmlFor="vault-cat" className="block text-xs font-semibold text-ink-600">Category</label>
                    <select
                      id="vault-cat"
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="mt-1 rounded-md border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      {VAULT_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="vault-file" className="block text-xs font-semibold text-ink-600">PDF / PNG / JPEG (max 5 MB)</label>
                    <input
                      id="vault-file"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <button type="submit" disabled={!uploadFile} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Encrypt &amp; Upload</span>
                  </button>
                </form>

                {docs.length === 0 ? (
                  <p className="text-sm text-ink-600">No documents uploaded yet.</p>
                ) : (
                  <ul className="divide-y divide-ivory-200">
                    {docs.map((doc) => (
                      <li key={doc._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <div className="font-semibold text-navy-900">{doc.display_name}</div>
                          <div className="text-xs text-ink-500">
                            {doc.category} · {(doc.byte_size / 1024).toFixed(1)} KB · Scan: <strong>{doc.scan_status}</strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <a
                            href={`${API_BASE_URL}/api/v1/vault/documents/${doc._id}/download`}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Download</span>
                          </a>
                          <button type="button" onClick={() => void handleShare(doc._id)} className="btn-secondary px-3 py-1.5 text-xs">
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Share</span>
                          </button>
                          <button type="button" onClick={() => void handleDelete(doc._id)} className="inline-flex items-center gap-1 rounded border border-civic-red/30 px-3 py-1.5 text-xs font-semibold text-civic-red hover:bg-civic-red-soft">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {/* Local Magic-Byte Signature Tester */}
        <div className="civic-card border-t-4 border-t-gold-600 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                <FileSearch className="h-4 w-4" aria-hidden="true" />
                <span>{t('vaultPage.checkerEyebrow')}</span>
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-navy-900">
                {t('vaultPage.checkerTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                {t('vaultPage.checkerDesc')}
              </p>
            </div>

            <label className="btn-primary cursor-pointer text-xs">
              <span>{t('vaultPage.inspectBtn')}</span>
              <input
                type="file"
                className="sr-only"
                onChange={(e) => void handleLocalInspect(e)}
              />
            </label>
          </div>

          {checkResult && (
            <div
              role="status"
              className={`mt-4 flex items-start gap-2.5 rounded-md border p-3.5 text-xs ${
                checkResult.status === 'accepted'
                  ? 'border-civic-green/30 bg-civic-green-soft text-civic-green-text'
                  : 'border-civic-red/30 bg-civic-red-soft text-civic-red'
              }`}
            >
              {checkResult.status === 'accepted' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <div>
                <div className="font-bold">{checkResult.filename}</div>
                <p className="mt-0.5">{checkResult.message}</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-serif text-xl font-bold text-navy-900">
              {t('vaultPage.categoriesTitle')}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {VAULT_CATEGORIES.map((cat) => (
                <div key={cat.id} className="civic-card p-4">
                  <div className="text-sm font-bold text-navy-900">{cat.label}</div>
                  <p className="mt-1 text-xs text-ink-600">{cat.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="civic-card p-5">
              <div className="flex items-center gap-2 text-navy-900">
                <ShieldCheck className="h-5 w-5 text-gold-700" aria-hidden="true" />
                <h2 className="font-serif text-base font-bold">
                  {t('vaultPage.safeguardsTitle')}
                </h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-ink-700">
                <li>• AES-256-GCM envelope encryption (unique DEK per file)</li>
                <li>• Private object storage (MinIO locally / S3-compatible in prod)</li>
                <li>• Strict ABAC ownership — admins cannot read private files</li>
                <li>• Magic-byte validation + ClamAV quarantine before marking clean</li>
                <li>• Crypto-shredding on delete + automatic share revocation</li>
                <li>• AI Legal Assistant cannot automatically access the vault</li>
              </ul>
            </div>

            <div className="rounded-md border border-gold-200 bg-civic-amber-soft p-5 text-xs leading-relaxed text-civic-amber">
              <div className="flex items-center gap-1.5 font-bold">
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('vaultPage.shareLimitTitle')}</span>
              </div>
              <p className="mt-2">{t('vaultPage.shareLimitBody')}</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
