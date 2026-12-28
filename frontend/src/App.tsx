import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingPanel } from './components/common/StatusUI';
import { MilestoneStubPage } from './components/common/MilestoneStubPage';

// Route-level code splitting keeps the initial JS payload fast on mobile devices
const HomePage = lazy(() => import('./features/home/HomePage').then((m) => ({ default: m.HomePage })));
const RightsCentrePage = lazy(() =>
  import('./features/rights/RightsCentrePage').then((m) => ({ default: m.RightsCentrePage }))
);
const RightDetailPage = lazy(() =>
  import('./features/rights/RightDetailPage').then((m) => ({ default: m.RightDetailPage }))
);
const LegalAidDirectoryPage = lazy(() =>
  import('./features/legal-aid/LegalAidDirectoryPage').then((m) => ({ default: m.LegalAidDirectoryPage }))
);
const FindAdvocatePage = lazy(() =>
  import('./features/advocates/FindAdvocatePage').then((m) => ({ default: m.FindAdvocatePage }))
);
const GuidedNavigatorPage = lazy(() =>
  import('./features/navigator/GuidedNavigatorPage').then((m) => ({ default: m.GuidedNavigatorPage }))
);
const AssistantPage = lazy(() =>
  import('./features/assistant/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const VaultPage = lazy(() =>
  import('./features/vault/VaultPage').then((m) => ({ default: m.VaultPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);

function RouteFallback() {
  return (
    <div className="civic-container py-12">
      <LoadingPanel />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/rights" element={<RightsCentrePage />} />
            <Route path="/rights/:slug" element={<RightDetailPage />} />
            <Route path="/legal-aid" element={<LegalAidDirectoryPage />} />
            <Route path="/find-advocate" element={<FindAdvocatePage />} />
            <Route path="/navigator" element={<GuidedNavigatorPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/vault" element={<VaultPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />

            <Route
              path="/privacy"
              element={
                <MilestoneStubPage
                  title="Privacy Policy & Data Minimization"
                  phaseLabel="Permanent Governance Policy"
                  summary="NyayaSetu collects as little personal information as possible. Public rights awareness and legal aid navigation require no account, store no case narratives, and never sell or train models on citizen documents."
                  officialUrl="https://www.meity.gov.in/"
                  officialLabel="Ministry of Electronics & IT (DPDP Framework)"
                  plannedFeatures={[
                    'Anonymous public browsing (local storage saves only UI language & text size)',
                    'Strict consent gate before any AI query processing',
                    'PII redaction firewall before LLM calls',
                    'Clear note that revoking a share link cannot erase previously saved copies',
                  ]}
                />
              }
            />

            <Route
              path="/disclaimer"
              element={
                <MilestoneStubPage
                  title="Legal Disclaimer"
                  phaseLabel="Permanent Governance Notice"
                  summary="NyayaSetu is an educational community-impact project providing general legal awareness and referrals to official authorities. It is not a government portal, does not replace a qualified advocate, and does not guarantee legal outcomes."
                  officialUrl="https://nalsa.gov.in/"
                  officialLabel="NALSA Official Legal Aid Services"
                  plannedFeatures={[
                    'Always verify statutory sections on India Code',
                    'Confirm DLSA/TLSC office timings and contact numbers directly',
                    'For emergencies, dial 112 immediately',
                  ]}
                />
              }
            />

            <Route
              path="*"
              element={
                <MilestoneStubPage
                  title="Page Not Found (404)"
                  phaseLabel="Navigation"
                  summary="The page you requested could not be found. Use the link below to return to the NyayaSetu homepage."
                  officialUrl="https://nalsa.gov.in/"
                  officialLabel="NALSA Official Portal"
                  plannedFeatures={[
                    'Check the URL for typing errors',
                    'Navigate via the top menu bar to Know Your Rights or Free Legal Aid',
                  ]}
                />
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
