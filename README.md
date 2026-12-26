# NyayaSetu — Privacy-First Legal Aid, Rights Awareness & AI Assistance Platform

> **"Making legal rights understandable, accessible, and secure for everyone."**

NyayaSetu is a public-service-grade legal awareness and free legal aid guidance platform initially focused on **Karnataka (Bengaluru Urban & Bengaluru Rural)**, designed to scale across all Indian districts and states.

Developed as a community-impact project (**25BCBPR308 — RNS Institute of Technology, Dept. of CSE — Cyber Security**) aligned with **Article 39A of the Constitution of India**, the **Legal Services Authorities Act, 1987**, and **UN SDG 16 (Peace, Justice and Strong Institutions)**.

---

## Important Legal Disclaimer

NyayaSetu provides **legal awareness and informational guidance only**. It does **not** constitute professional legal advice, does not replace a qualified advocate, and does not guarantee legal outcomes. Always verify legal details and office contacts with official authorities (NALSA, KSLSA, DLSA, TLSC, or India Code).

---

## Project Architecture (Monorepo)

| Folder | Purpose | Status |
| --- | --- | --- |
| `frontend/` | React 18 + Vite + TypeScript + Tailwind CSS + i18next (EN, KN, HI) | Phase 1 (Active) |
| `backend/` | Node.js + Express + TypeScript REST API + MongoDB Atlas + RBAC | Phase 3 (Planned) |
| `ai-service/` | Python + FastAPI + Qdrant RAG + AI Privacy Firewall + NLP/Training | Phase 4 & 6 (Planned) |
| `data/verified-seed/` | Source-verified legal rights, districts, and office records (no fake data) | Phase 2 (Planned) |
| `docs/` | Architecture records, threat model, data dictionary, NLP training plan | Active |

---

## Quick Start (Phase 1 — Frontend)

Requirements: **Node.js** (20+ recommended) and **npm**.

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Available Scripts (`frontend/`)

- `npm run dev` — Start local development server
- `npm run typecheck` — Run strict TypeScript type-checking
- `npm run build` — Build production bundle in `frontend/dist/`
- `npm run preview` — Serve the production build locally

---

## Visual & Accessibility Standards

- **Palette:** Deep Civic Navy (`#0B2545`), Warm Ivory (`#FAF8F4`), Muted Antique Gold (`#9E772C`), high-contrast slate ink (`#17202E`)
- **Typography:** `Inter` (English), `Noto Sans Kannada` (Kannada), `Noto Sans Devanagari` (Hindi), `Source Serif 4` (institutional display headings)
- **Accessibility:** Keyboard skip-link, semantic landmarks, `A- / A / A+` font scaling, WCAG 2.1 AA focus indicators, mobile-responsive layout
- **Emblem Compliance:** Uses an original NyayaSetu geometric emblem — intentionally does **not** reproduce the official State Emblem of India.

---

## Documentation

- [System Architecture](docs/architecture.md)
- [NLP & Model Training Plan](docs/nlp-and-model-training-plan.md)
