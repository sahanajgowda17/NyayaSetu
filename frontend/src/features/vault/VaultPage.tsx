import { useState, type ChangeEvent } from 'react';
import {
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  Share2,
} from 'lucide-react';

const VAULT_CATEGORIES = [
  { id: 'identity', label: 'Identity Documents', desc: 'Keep copies off public chats.' },
  { id: 'education', label: 'Educational Documents', desc: 'Marksheets, degree & transfer certificates.' },
  { id: 'employment', label: 'Employment Documents', desc: 'Offer letters, pay slips, termination notices.' },
  { id: 'property', label: 'Property Documents', desc: 'Registered deeds, RTC/Pahani, EC extracts.' },
  { id: 'legal', label: 'Legal Documents', desc: 'Court notices, RTI filings, acknowledgments.' },
  { id: 'financial', label: 'Financial Documents', desc: 'Receipts, invoices, warranty proofs.' },
  { id: 'other', label: 'Other Personal Records', desc: 'Categorized privately under your account.' },
];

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

export function VaultPage() {
  const [checkResult, setCheckResult] = useState<LocalCheckResult | null>(null);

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
          'Rejected by magic-byte inspection: leading file bytes do not match a valid PDF, PNG, or JPEG header (protects against disguised executables or scripts).',
      });
      return;
    }

    if (file.type && file.type !== matched.mime) {
      setCheckResult({
        filename: file.name,
        sizeBytes: file.size,
        status: 'rejected',
        message: `MIME mismatch: browser declared "${file.type}", but header bytes belong to ${matched.label}.`,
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
            <span>Optional · Zero-Trust · Encrypted Storage</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
            Zero-Trust Document Vault
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-ivory-200">
            You <strong>never</strong> need an account to explore legal rights or find
            free legal aid. This optional module lets citizens organize personal records
            privately with AES-256-GCM envelope encryption and revocable sharing.
          </p>
        </div>
      </section>

      <section className="civic-container py-10 sm:py-12">
        {/* Local Magic-Byte Signature Tester */}
        <div className="civic-card mb-8 border-t-4 border-t-gold-600 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                <FileSearch className="h-4 w-4" aria-hidden="true" />
                <span>Interactive Security Check (100% Local in Browser)</span>
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-navy-900">
                Test File Signature &amp; Size Validation
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                Select any file to verify how NyayaSetu inspects leading magic bytes
                (PDF, PNG, JPEG) and enforces the 5 MB cap before allowing upload. Your
                file is <strong>not uploaded or transmitted</strong> anywhere.
              </p>
            </div>

            <label className="btn-primary cursor-pointer text-xs">
              <span>Inspect Local File</span>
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

        {/* Categories + Controls */}
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-serif text-xl font-bold text-navy-900">
              Supported Private Document Categories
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
                <h2 className="font-serif text-base font-bold">Zero-Trust Safeguards</h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-ink-700">
                <li>• AES-256-GCM envelope encryption (unique DEK per file)</li>
                <li>• Private object storage (MinIO locally / S3-compatible in prod)</li>
                <li>• Strict ABAC ownership — admins cannot read private files</li>
                <li>• Magic-byte validation + ClamAV quarantine before marking clean</li>
                <li>• Append-only audit logs for register, share, revoke, and delete</li>
                <li>• AI Legal Assistant cannot automatically access the vault</li>
              </ul>
            </div>

            <div className="rounded-md border border-gold-200 bg-civic-amber-soft p-5 text-xs leading-relaxed text-civic-amber">
              <div className="flex items-center gap-1.5 font-bold">
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Important Sharing Limitation</span>
              </div>
              <p className="mt-2">
                Short-lived share links (max 7 days) store only a SHA-256 token hash and
                can be revoked anytime. However, <strong>revocation cannot erase copies
                already downloaded, saved, or photographed by a recipient</strong>.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
