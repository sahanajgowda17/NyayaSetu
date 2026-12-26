import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { HomePage } from './features/home/HomePage';
import { MilestoneStubPage } from './components/common/MilestoneStubPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />

          <Route
            path="/rights"
            element={
              <MilestoneStubPage
                title="Rights Awareness Centre"
                phaseLabel="Phase 2 — Verified Legal Knowledge Base"
                summary="Searchable, externalized legal rights modules covering RTI, Labour Rights, PWDVA 2005, Consumer Protection Act 2019, Property & Land Rights, Fundamental Rights, and Free Legal Aid."
                officialUrl="https://www.indiacode.nic.in/"
                officialLabel="India Code (Official Acts)"
                plannedFeatures={[
                  'Simple-language explanations in English, Kannada, and Hindi',
                  'Relevant statutory provisions & who each right applies to',
                  'Practical examples, next steps, and general document checklists',
                  'Verified official government source links & last-verified dates',
                ]}
              />
            }
          />

          <Route
            path="/rights/:slug"
            element={
              <MilestoneStubPage
                title="Legal Right Detail Record"
                phaseLabel="Phase 2 — Source-Verified Content"
                summary="Individual rights pages load structured, verified JSON/API records so content can be updated and re-verified without rebuilding the frontend."
                officialUrl="https://www.indiacode.nic.in/"
                officialLabel="India Code (Official Repository)"
                plannedFeatures={[
                  'Verified statutory references and plain-language breakdown',
                  'Official source link with verification timestamp',
                  'Downloadable/printable general document checklist',
                ]}
              />
            }
          />

          <Route
            path="/legal-aid"
            element={
              <MilestoneStubPage
                title="Find Free Legal Aid (Karnataka)"
                phaseLabel="Phase 2 — Verified District Directory"
                summary="District-wise directory connecting citizens to NALSA, KSLSA, DLSA (Bengaluru Urban & Bengaluru Rural), TLSCs, and Lok Adalat information."
                officialUrl="https://kslsa.kar.nic.in/"
                officialLabel="Karnataka State Legal Services Authority (KSLSA)"
                plannedFeatures={[
                  'State and district selector designed to scale nationwide',
                  'Strict Verified vs. Needs Verification badge on every record',
                  'Free OpenStreetMap/Leaflet office locations for verified coordinates',
                  'Zero fabricated addresses or telephone numbers',
                ]}
              />
            }
          />

          <Route
            path="/navigator"
            element={
              <MilestoneStubPage
                title="Guided Legal Help Navigator"
                phaseLabel="Phase 2 — Anonymous Step-by-Step Wizard"
                summary="An 8-step privacy-first wizard guiding citizens from an everyday concern to potentially relevant rights, a general document checklist, and district-level legal aid offices."
                officialUrl="https://nalsa.gov.in/"
                officialLabel="National Legal Services Authority (NALSA)"
                plannedFeatures={[
                  'Zero login and zero storage of personal case narratives',
                  'General non-sensitive question branching by problem category',
                  'Non-binding guidance with official next-step referrals',
                ]}
              />
            }
          />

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
