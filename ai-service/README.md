# NyayaSetu AI Service (RAG + NLP + Model Training)

Scheduled for **Phase 4 (AI & NLP)** and **Phase 6 (AI Privacy Firewall)**.

## Planned Modules

- `app/firewall/` — Deterministic Indian PII regex/checksum detectors (Aadhaar, PAN, phone, email) + fine-tuned NER redaction + prompt-injection guard
- `app/ingestion/` — Verified public-document chunking, source URL tagging, SHA-256 verification checksums
- `app/retrieval/` — Multilingual embeddings (`intfloat/multilingual-e5-small`) + Qdrant vector search filtered strictly by `verification_status == "verified"`
- `app/nlp/` — Custom trained **multilingual legal topic/intent classifier** (EN / KN / HI)
- `app/generation/` — Grounded answer synthesis + mandatory citation/uncertainty checks + optional QLoRA adapter
- `evaluation/` — Held-out benchmark measuring Macro-F1, Recall@k, citation correctness, hallucination rate, PII leakage, and prompt-injection resistance

## Prerequisite (Before Phase 4)

Install **Python 3.12** from https://www.python.org/downloads/ (check *"Add python.exe to PATH"*), because the current machine only has the Windows Store `python.exe` stub.

See [docs/nlp-and-model-training-plan.md](../docs/nlp-and-model-training-plan.md) for the complete training roadmap.
