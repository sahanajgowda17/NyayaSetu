import { Outlet } from 'react-router-dom';
import { SkipLink } from './SkipLink';
import { UtilityBar } from './UtilityBar';
import { SiteHeader } from './SiteHeader';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { SiteFooter } from './SiteFooter';

export function AppLayout() {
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
