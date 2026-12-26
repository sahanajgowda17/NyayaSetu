import { CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface VerificationBadgeProps {
  status: string;
  lastVerified?: string | null;
}

export function VerificationBadge({ status, lastVerified }: VerificationBadgeProps) {
  const { t } = useTranslation();
  const isNeedsVerification = status === 'needs_verification';

  if (isNeedsVerification) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-gold-200 bg-civic-amber-soft px-2 py-0.5 text-[11px] font-semibold text-civic-amber">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{t('badges.needsVerification')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-civic-green/25 bg-civic-green-soft px-2 py-0.5 text-[11px] font-semibold text-civic-green-text">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>
        {status === 'verified_portal_root'
          ? t('badges.officialPortal')
          : t('badges.sourceBaseline')}
        {lastVerified ? ` · ${lastVerified}` : ''}
      </span>
    </span>
  );
}

export function LoadingPanel({ label = 'Loading verified records…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="civic-card flex items-center justify-center gap-2.5 p-10 text-sm text-ink-600"
    >
      <Loader2 className="h-4 w-4 animate-spin text-navy-900" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorPanel({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-civic-red/30 bg-civic-red-soft p-5 text-sm text-civic-red"
    >
      <strong className="font-semibold">Unable to load data:</strong> {message}
    </div>
  );
}
