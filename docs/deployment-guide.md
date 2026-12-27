# NyayaSetu — Production Deployment & Operations Guide

## 1. Current Live Static Deployment
- **Live URL:** https://sahanajgowda17.github.io/NyayaSetu/
- **Hosting:** GitHub Pages via `.github/workflows/pages.yml` (`VITE_BASE_PATH=/NyayaSetu/`)
- **Safety behavior:** Without `VITE_API_BASE_URL` or `VITE_AI_API_BASE_URL`, `/vault`, `/admin`, and `/assistant` cleanly display **Static Deployment Mode** and never attempt to contact a visitor's `localhost`.

## 2. Full-Stack Production Architecture (Free / Low-Cost Tiers)

| Service | Host | Root Dir | Required Secrets |
| --- | --- | --- | --- |
| **Frontend SPA** | GitHub Pages or Vercel | `frontend/` | Optional `VITE_API_BASE_URL`, `VITE_AI_API_BASE_URL` |
| **Main Backend API** | Render (`render.yaml`) | `backend/` | `MONGODB_URI`, `JWT_SECRET`, `VAULT_MASTER_KEY`, `CORS_ORIGIN`, `S3_*`, `CLAMAV_HOST` |
| **AI Service (RAG)** | Render (`render.yaml`) | `ai-service/` | `CORS_ORIGINS`, `QDRANT_URL`, `QDRANT_API_KEY`, `LLM_API_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL_NAME` |
| **Database** | MongoDB Atlas M0 | Cloud | Enable TLS & least-privilege DB user |
| **Vector DB** | Qdrant Cloud Free | Cloud | Collection: `nyayasetu_verified_legal_chunks` |
| **Vault Storage** | Cloudflare R2 / AWS S3 | Private bucket | **Block all public access!** |
| **Malware Scanner** | ClamAV container | Internal VPC/Docker | Port `3310` (never exposed publicly) |

## 3. Data Retention & Backup Recommendations
- `guided_help_sessions`, `user_sessions`, and `password_reset_tokens` auto-expire via MongoDB **TTL indexes**.
- Enable **MongoDB Atlas automated snapshots** and **S3/R2 bucket versioning** with lifecycle purge for shredded/deleted vault objects.
- Keep `audit_logs` and `security_events` append-only with restricted read access (`security_admin`).
- **Pre-launch security checklist:** Rotate distinct `JWT_SECRET` and `VAULT_MASTER_KEY`, enroll **TOTP MFA** on every admin account immediately after `npm run seed`, set `CLAMAV_REQUIRED=true`, restrict `CORS_ORIGIN` strictly to your HTTPS domain, and run an **OWASP ZAP** staging scan.
