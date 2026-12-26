import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { HomePage } from './features/home/HomePage';
import { RightsCentrePage } from './features/rights/RightsCentrePage';
import { RightDetailPage } from './features/rights/RightDetailPage';
import { LegalAidDirectoryPage } from './features/legal-aid/LegalAidDirectoryPage';
import { GuidedNavigatorPage } from './features/navigator/GuidedNavigatorPage';
import { AdminDashboardPage } from './features/admin/AdminDashboardPage';
import { MilestoneStubPage } from './components/common/MilestoneStubPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />

          <Route path="/rights" element={<RightsCentrePage />} />
          <Route path="/rights/:slug" element={<RightDetailPage />} />
          <Route path="/legal-aid" element={<LegalAidDirectoryPage />} />
          <Route path="/navigator" element={<GuidedNavigatorPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          <Route
            path="/assistant"
            element={
              <MilestoneStubPage
                title="AI Legal Assistant & Privacy Firewall"
                phaseLabel="Phase 4 (RAG + NLP Training) & Phase 6 (Firewall)"
                summary="Multilingual (English, Kannada, Hindi) RAG assistant powered by verified legal chunks in Qdrant, custom NLP topic classification, Indian PII NER redaction, and safe abstention."
                officialUrl="https://nalsa.gov.in/"
                officialLabel="NALSA Official Portal (15100)"
                plannedFeatures={[
                  'Custom multilingual legal topic/intent classifier (Macro-F1 evaluated)',
                  'Indian PII NER detector (Aadhaar, PAN, phone, address redaction)',
                  'Source-grounded RAG with mandatory citations & last-verified dates',
                  'Optional QLoRA fine-tuning evaluated against un-tuned baseline',
                ]}
              />
            }
          />

          <Route
            path="/vault"
            element={
              <MilestoneStubPage
                title="Optional Zero-Trust Document Vault"
                phaseLabel="Phase 5 — Zero-Trust Storage & Sharing"
                summary="Optional, opt-in encrypted document storage and short-lived sharing for citizens who choose to organize documents. Public legal awareness always works without an account."
                officialUrl="https://www.meity.gov.in/"
                officialLabel="MeitY — Data Protection & Cybersecurity"
                plannedFeatures={[
                  'Argon2id auth + MFA + RBAC/ABAC least-privilege access',
                  'AES-256-GCM envelope encryption in private object storage',
                  'Magic-byte MIME validation + ClamAV malware scanning & quarantine',
                  'Expiring, revocable sharing links & append-only audit logs',
                ]}
              />
            }
          />

          <Route
            path="/privacy"
            element={
              <MilestoneStubPage
                title="Privacy Policy & Data Minimization"
                phaseLabel="Phase 1 Policy Baseline"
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
                  'Navigate via the top menu bar to Rights Awareness or Free Legal Aid',
                ]}
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
