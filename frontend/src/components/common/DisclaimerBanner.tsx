import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function DisclaimerBanner() {
  const { t } = useTranslation();

  return (
    <div
      role="note"
      className="border-b border-gold-200 bg-civic-amber-soft text-civic-amber"
    >
      <div className="civic-container flex items-start gap-2.5 py-2.5 text-xs sm:items-center sm:text-[13px]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
        <p className="leading-snug">
          <strong className="font-semibold">{t('notice.tag')}:</strong>{' '}
          {t('notice.text')}
        </p>
      </div>
    </div>
  );
}
