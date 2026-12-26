# NyayaSetu — Free / Low-Cost Deployment Guide (Phase 7)

## Recommended Stack (Student & Community-Impact Budget)

| Component | Recommended Free Tier | Folder / Root Directory |
| --- | --- | --- |
| **Frontend SPA** | Vercel or Cloudflare Pages | `frontend/` (`npm run build` → `dist/`) |
| **Main Backend API** | Render Web Service (free tier) | `backend/` (`npm run build` → `npm start`) |
| **Database** | MongoDB Atlas M0 (free 512 MB) | Cloud connection string in `MONGODB_URI` |
| **Vector DB** | Qdrant Cloud Free Tier (1 GB) | `QDRANT_URL` + `QDRANT_API_KEY` |
| **AI Service (FastAPI)** | Render / Railway / Hugging Face Spaces | `ai-service/` (`uvicorn app.main:app`) |
| **Private Vault Storage** | Cloudflare R2 (10 GB free) / MinIO locally | Private bucket only (public access OFF) |

## Pre-Deployment Checklist

1. **Generate strong secrets** (`JWT_SECRET`, `VAULT_MASTER_KEY`) — never reuse dev defaults.
2. **Restrict `CORS_ORIGIN`** to your exact production HTTPS frontend domain (no `*`).
3. **Seed MongoDB Atlas** once via `npm run seed` inside `backend/` with `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` set, then clear those bootstrap variables from your host.
4. **Ingest verified Qdrant chunks** via `python app/ingestion/ingest_verified_seed.py`.
5. **Run all CI checks** (`npm test`, `npm run typecheck`, `npm run build`, `pytest`, `npm audit --omit=dev`).
6. **Verify HTTPS / TLS**, security headers (`Helmet`), and that `Needs Verification` legal aid records are manually confirmed before removing their badge.
