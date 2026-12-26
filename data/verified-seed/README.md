# NyayaSetu — Verified Seed Data Layer (`data/verified-seed/`)

These JSON files are the **single source of truth** for public legal awareness content during Phase 2 (and will seed MongoDB Atlas collections in Phase 3).

## Files
- `legal-sources.json` — Official authoritative sources (India Code, NALSA, KSLSA, Ministry portals)
- `districts.karnataka.json` — Karnataka focus districts (Bengaluru Urban, Bengaluru Rural) with taluk structure ready to scale nationwide
- `legal-rights.json` — All 7 core rights in English (`en`), Kannada (`kn`), and Hindi (`hi`)
- `legal-aid-offices.json` — Statutory hierarchy (NALSA, KSLSA, DLSA, TLSC, Lok Adalat). **Zero fabricated street addresses or phone numbers** — records awaiting live confirmation are marked `"verification_status": "needs_verification"`.
- `problem-categories.json` — Declarative configuration for the 8-step Guided Legal Help Navigator.

## Strict Accuracy Policy
- Do **not** insert fictional phone numbers, street addresses, or GPS coordinates.
- Do **not** hardcode frequently changing state ceilings (e.g., annual income limits, minimum wage VDA rates, or court fee schedules); link users to the official authority to confirm current notifications.
- After editing any file here, run `npm run sync:data` inside `frontend/` (also runs automatically before `npm run dev` and `npm run build`).
