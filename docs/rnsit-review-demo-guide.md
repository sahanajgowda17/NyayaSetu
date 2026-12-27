# NyayaSetu — RNSIT Review Demo Script & Viva Q&A Guide

**Course:** `25BCBPR308` Community Project — Dept. of CSE (Cyber Security), RNS Institute of Technology  
**Team:** S Pavitra (`1RN25CY095`), Sahana J Gowda (`1RN25CY098`), Samreen Taj S (`1RN26CY807`), Adithya HM (`1RN26CY811`)  
**Guide:** Ms. Nayana CP  
**Live Portal:** https://sahanajgowda17.github.io/NyayaSetu/  
**Repository:** https://github.com/sahanajgowda17/NyayaSetu  

---

## 1. Live Demo Flow (~5–6 Minutes)

1. **Homepage (`/`):**
   - Point out the Government-of-India civic design system (Navy `#0B2545`, Ivory `#FAF8F4`, Gold `#9E772C`, original geometric seal — **intentionally does not use the State Emblem of India**).
   - Toggle **A- / A / A+** font scaling and press `Tab` once to show the **Skip to main content** accessibility link.
   - Switch **English → ಕನ್ನಡ → हिन्दी** (zero lag — translations are bundled synchronously!).
2. **Know Your Rights (`/rights`):**
   - Show **12 verified source-linked guides** (including Cyber Crime `1930`, Senior Citizens `14567`, RTE, Police/FIR/Arrest, and Tenancy).
   - Open **Right to Information (RTI)** → check off documents locally (explain zero server upload) → show **Print guide & checklist**.
3. **Free Legal Aid Directory & Map (`/legal-aid`):**
   - Show the **interactive OpenStreetMap/Leaflet map** (zero Google Maps billing!) with verified **KSLSA Nyaya Degula**, **DLSA Bengaluru Urban**, **DLSA Bengaluru Rural**, and **High Court of Karnataka** pins.
   - Click a pin or **Show on map** → show official address, phone, email, `15100` helpline, and **Directions** link.
   - Explain why TLSC / Lok Adalat records remain explicitly marked **`Needs Verification`** (zero fabricated contacts!).
4. **Guided Legal Help Navigator (`/navigator`):**
   - Select **Domestic Violence / Safety Concern** → answer **Yes** to immediate danger → show the instant red **112 / 181 safety alert**.
   - Click through the 8 steps showing zero login and non-binding disclaimer.
5. **AI & Voice Assistant (`/assistant`):**
   - Show the **Speak Question** microphone button (Web Speech API `en-IN` / `kn-IN` / `hi-IN`).
   - Show the **explicit consent checkbox** and the **Privacy Rule** warning against entering Aadhaar/PAN.
   - Explain the **AI Privacy Firewall** pipeline (Verhoeff Aadhaar check → prompt-injection blocking → Qdrant verified-only retrieval → citation validator → safe abstention).
6. **Zero-Trust Document Vault (`/vault`):**
   - Highlight **"Static Deployment Mode"** (never leaks requests to a visitor's `localhost`).
   - Run the **100% local Magic-Byte Signature Checker** with a valid PDF vs. a renamed `.txt`/`.exe` file — explain AES-256-GCM envelope encryption, ClamAV `zINSTREAM` quarantine, crypto-shredding on delete, and **no admin read-all backdoor**.
7. **Automated Quality & Security Evidence (GitHub Actions):**
   - Open `https://github.com/sahanajgowda17/NyayaSetu/actions` → show all 3 CI jobs passing (**Frontend 6/6**, **Backend 23/23**, **AI Privacy Firewall pytest**).

---

## 2. Technical Viva / Panel Q&A Cheat-Sheet

- **Why Tailwind CSS instead of Bootstrap (mentioned in Review 1 slide 14)?**  
  Smaller gzipped CSS, stricter civic design-token control, and cleaner keyboard-focus accessibility across English, Kannada, and Hindi.
- **Why not use the official Lion Capital State Emblem?**  
  Under the *State Emblem of India (Prohibition of Improper Use) Act, 2005*, non-government/academic portals must not display it. We designed an original scales-and-bridge civic emblem.
- **Why RAG instead of training a legal LLM from scratch?**  
  Training from scratch costs huge compute and risks hallucinated laws. RAG keeps answers grounded in verifiable, source-tagged statutory records (India Code, NALSA, KSLSA), and we paired it with **optional** NLP intent-classifier and QLoRA fine-tuning scripts (`ai-service/training/`).
- **How does your Document Vault protect against malicious uploads & admin snooping?**  
  Magic-byte signature inspection (rejects renamed `.exe`/HTML), 5 MB cap, pure-Node ClamAV `zINSTREAM` TCP scanning, AES-256-GCM **envelope encryption** (unique DEK per file wrapped with dedicated `VAULT_MASTER_KEY`, zeroed in memory after use), opaque UUID storage keys in private MinIO/S3, strict ABAC (`owner_id == req.user.sub` — even `super_admin` is denied), crypto-shredding on delete, and SHA-256 hashed revocable share tokens.
- **How did you prevent NoSQL injection, XSS, and brute-force attacks?**  
  Recursive `$`/`.`/`__proto__` sanitizer + strict Zod schemas (`.strict()`), React output escaping + Helmet CSP + `nosniff`, salted `crypto.scrypt` with timing-safe compare, rate limiting, progressive account lockout (`HTTP 423`), rotating refresh tokens with **reuse detection**, and RFC 6238 **TOTP MFA**.
- **What still needs to be done before real public launch?**  
  Live cloud hosting (Render + MongoDB Atlas M0 + Qdrant Cloud + Cloudflare R2 + ClamAV), transactional email API keys, managed KMS for `VAULT_MASTER_KEY`, Python 3.12 NLP classifier training on expanded EN/KN/HI data (300+ rows/language), OWASP ZAP staging scan, and advocate review of Kannada/Hindi legal wording.

---

## 3. Quick Local Docker Build Commands (Optional)
```powershell
docker build -t nyayasetu-api ./backend
docker build -t nyayasetu-ai ./ai-service
docker compose up -d
```
