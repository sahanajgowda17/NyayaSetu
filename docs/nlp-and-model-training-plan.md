# NyayaSetu — NLP & Model Training Roadmap (Phase 4 & 4B)

This plan adds **genuine, reproducible NLP and model training** to NyayaSetu **without violating accuracy, privacy, or legal-safety rules**.

## Core Engineering Principle: Measure RAG First, Train Models Where Training Actually Helps

We will **not** train a foundation LLM from scratch (costly, data-hungry, and high hallucination risk for Indian law). Instead, we follow the industry-standard **hybrid NLP + RAG + targeted fine-tuning** stack:

---

## Track 1: Custom Multilingual Legal Topic / Intent Classifier (Training Task #1)
- **Purpose:** Classify incoming citizen queries (English, Kannada, Hindi — plus later transliterated Kannada like *"nanna salary bandilla"*) into the 7 core legal categories + `emergency_escalation` + `out_of_scope` *before* retrieval.
- **Why train it?** Faster, cheaper, explainable, works offline/CPU, improves Qdrant retrieval filtering, and gives crisp quantitative ML metrics for your project review (Accuracy, Macro-F1, Confusion Matrix).
- **Base Model:** Fine-tuned `distilbert-base-multilingual-cased` or `ai4bharat/indic-bert` / `xlm-roberta-base` (open-weight Hugging Face).
- **Dataset:** Curated, human-reviewed synthetic + public FAQ dataset (**zero private citizen documents**). Split into train / validation / stratified test sets with balanced EN/KN/HI coverage.
- **Metrics:** Macro-F1, per-class Precision/Recall, calibration curve, latency (ms on CPU).

## Track 2: Indian Legal & PII Named Entity Recognition (NER) (Training / Fine-Tuning Task #2)
- **Purpose:** Power the **AI Privacy Firewall** — automatically detect and redact sensitive Indian identifiers before any query touches an LLM or log.
- **Entities:** `AADHAAR`, `PAN`, `PHONE_IN`, `EMAIL`, `BANK_ACCOUNT`, `IFSC`, `CASE_NUMBER`, `PERSON_NAME`, `ADDRESS`, `DATE`.
- **Hybrid Design:**
  1. Deterministic regex + checksum validators (e.g., Verhoeff checksum for Aadhaar format, PAN pattern `[A-Z]{5}[0-9]{4}[A-Z]`).
  2. Fine-tuned multilingual token-classification model (`xlm-roberta-base` / `ai4bharat/IndicNER` adapter) for names and street addresses in English, Kannada, and Hindi.
- **Metrics:** Entity-level F1, **PII Recall** (minimizing false negatives is critical for privacy!), false-positive over-redaction rate.

## Track 3: Multilingual Embedding Fine-Tuning for Legal Retrieval (Training Task #3 — Optional Upgrade)
- **Purpose:** Improve RAG recall specifically for everyday citizen phrasing ↔ formal Indian statutory text (e.g., *"boss didn't pay wages for 2 months"* → Payment of Wages / Labour rights chunks).
- **Base Model:** `intfloat/multilingual-e5-small` (compact, fast, strong multilingual baseline).
- **Training Method:** Contrastive learning (`MultipleNegativesRankingLoss` in `sentence-transformers`) using curated `(citizen_question, verified_legal_passage)` pairs.
- **Evaluation:** Compare baseline vs. fine-tuned embeddings using **Recall@3**, **Recall@5**, and **MRR@10** on a held-out golden test set.

## Track 4: Grounded Answer Generator Fine-Tuning via LoRA / QLoRA (Training Task #4 — Phase 4B)
- **Purpose:** Train a small open-weight instruction model (e.g., 1.5B–3B/7B class via free Google Colab T4 GPU with `peft` + `bitsandbytes` 4-bit QLoRA) to strictly follow NyayaSetu's citation format, plain-language tone, multilingual output, and **safe abstention** when context is missing.
- **Dataset Format:** Instruction-tuning JSONL with three balanced behaviors:
  1. Grounded answer with exact `[Source: Act, Section]` citations
  2. Clarifying question when the user's query is ambiguous
  3. Safe refusal / abstention redirecting to `15100` / DLSA when evidence is missing
- **Guardrail:** Keep fine-tuned adapter evaluated strictly against the un-tuned baseline on **hallucination rate**, **citation correctness**, **unsupported claims**, and **prompt-injection resistance**.

---

## Compute & Tooling Requirements (Free / Low-Cost)
- **Local Python setup (install before Phase 4):** Python `3.12` (or `uv`) with `torch`, `transformers`, `datasets`, `sentence-transformers`, `peft`, `scikit-learn`, `evaluate`, `qdrant-client`.
- **Training hardware:** Track 1 (intent classifier) runs smoothly on CPU or laptop GPU; Tracks 2–4 run free on **Google Colab T4 GPU** or **Kaggle P100/T4**.
- **Privacy guarantee:** **No private citizen document or real case file is ever used as training data.** Every training dataset is synthetic, anonymized, or derived from public statutory texts (India Code, NALSA, KSLSA) with source attribution.
