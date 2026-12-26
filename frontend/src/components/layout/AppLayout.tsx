import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SkipLink } from './SkipLink';
import { UtilityBar } from './UtilityBar';
import { SiteHeader } from './SiteHeader';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { SiteFooter } from './SiteFooter';

export function AppLayout() {
  const { ready } = useTranslation();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100 text-sm font-medium text-navy-900">
        Loading NyayaSetu…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory-100 text-ink-900">
      <SkipLink />
      <UtilityBar />
      <SiteHeader />
      <DisclaimerBanner />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
