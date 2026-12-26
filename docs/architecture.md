# NyayaSetu — System Architecture & Decision Records

## 1. Layered Zero-Trust Overview

1. **Presentation Tier (`frontend/`)**: React + Vite + TypeScript + Tailwind CSS + i18next (English, Kannada, Hindi). Fully functional without login for public rights awareness, directory browsing, and guided navigation.
2. **Application Tier (`backend/`)**: Node.js + Express + TypeScript REST API handling public content delivery, admin RBAC/MFA content management, and the optional Zero-Trust Document Vault metadata service.
3. **AI & Privacy Tier (`ai-service/`)**: Python + FastAPI service hosting the **AI Privacy Firewall** (PII detection/redaction + prompt-injection guard), multilingual **RAG pipeline** over Qdrant, and custom **NLP models** (topic classifier, NER redactor, optional LoRA adapter).
4. **Data Tier**: MongoDB Atlas (structured verified records, TTL anonymous guided sessions, append-only audit logs), Qdrant (verified legal chunk vectors), and private encrypted object storage (optional vault documents).

## 2. Key Architecture Decision Records (ADRs)

### ADR-001: Tailwind CSS over Bootstrap
- **Decision:** Use Tailwind CSS with semantic design tokens (`navy`, `ivory`, `gold`, `civic-green`, `alert-red`).
- **Reason:** Strict Government-of-India-grade typographic control, smaller production CSS bundle, cleaner accessibility focus states, and easier maintenance across modules.

### ADR-002: Original Civic Seal (Legal Emblem Compliance)
- **Decision:** Use a custom geometric scales-of-justice emblem (`BrandMark.tsx`) rather than the State Emblem of India.
- **Reason:** Under the State Emblem of India (Prohibition of Improper Use) Act, 2005, non-government and student platforms must not display the official Lion Capital emblem.

### ADR-003: Externalized Source-Verified Legal Content
- **Decision:** Every legal right, FAQ, and legal aid office record requires `source_url`, `verification_status` (`verified` / `needs_verification`), and `last_verified_at`.
- **Reason:** Directly prevents stale or fabricated legal data (e.g., eCourts metadata gaps highlighted in literature).

### ADR-004: Decoupled Optional Vault & AI Firewall
- **Decision:** Citizens never need an account to access public legal awareness. If a user opts into the Document Vault (Phase 5), files are encrypted in private object storage and strictly isolated from AI queries unless explicitly consented and redacted through the AI Privacy Firewall.

### ADR-005: Free / Low-Cost First Infrastructure
- **Frontend:** Vercel / Cloudflare Pages (free tier)
- **Backend & AI API:** Render / Railway (free/low-cost tier)
- **Database:** MongoDB Atlas M0 (free tier)
- **Vector DB:** Qdrant Cloud (free tier) or local Docker
- **Maps:** Leaflet + OpenStreetMap + verified deep links (avoids Google Maps billing surprises)
