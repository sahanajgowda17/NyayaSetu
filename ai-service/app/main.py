"""FastAPI RAG & AI Privacy Firewall service for NyayaSetu."""

from __future__ import annotations

import os
from typing import List, Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.firewall.privacy_firewall import inspect_and_redact, wrap_untrusted_context

app = FastAPI(
    title="NyayaSetu AI Legal Assistant Service",
    version="0.1.0",
    description="Privacy-first multilingual RAG service with PII redaction, prompt-injection defense, and safe abstention.",
)

origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:5000").split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

DISCLAIMER = (
    "Legal awareness and informational guidance only — not professional legal advice, "
    "not a substitute for a qualified advocate, and not a guarantee of any legal outcome."
)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1500)
    language: Literal["en", "kn", "hi"] = "en"
    consent_given: bool = Field(
        ...,
        description="Explicit citizen consent to process the redacted question through the AI pipeline.",
    )


class SourceCitation(BaseModel):
    title: str
    url: str
    act_name: str
    last_verified_at: str
    relevance_score: float


class AskResponse(BaseModel):
    status: Literal["answered", "abstained", "urgent_escalation", "blocked_injection"]
    predicted_topic: str
    language: str
    explanation: str
    redacted_pii_types: List[str]
    sources: List[SourceCitation]
    suggested_checklist: List[str]
    confidence_level: Literal["high", "medium", "low", "none"]
    uncertainty_note: Optional[str]
    disclaimer: str = DISCLAIMER


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "nyayasetu-ai-service",
        "qdrant_collection": os.getenv("QDRANT_COLLECTION", "nyayasetu_verified_legal_chunks"),
    }


def _retrieve_verified(query: str, language: str):
    """Retrieve strictly verified chunks from Qdrant using multilingual embeddings."""
    try:
        from qdrant_client import QdrantClient
        from qdrant_client.models import FieldCondition, Filter, MatchAny
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise RuntimeError(
            "AI dependencies not installed. Create a Python 3.12 venv and run pip install -r requirements.txt."
        ) from exc

    qdrant_url = os.getenv("QDRANT_URL", "http://127.0.0.1:6333")
    collection = os.getenv("QDRANT_COLLECTION", "nyayasetu_verified_legal_chunks")
    model_name = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-small")

    model = SentenceTransformer(model_name)
    query_vec = model.encode(f"query: {query}", normalize_embeddings=True).tolist()

    client = QdrantClient(url=qdrant_url, api_key=os.getenv("QDRANT_API_KEY") or None)
    results = client.search(
        collection_name=collection,
        query_vector=query_vec,
        limit=3,
        query_filter=Filter(
            must=[
                FieldCondition(
                    key="verification_status",
                    match=MatchAny(any=["verified", "verified_baseline"]),
                ),
                FieldCondition(
                    key="language",
                    match=MatchAny(any=[language, "en"]),
                ),
            ]
        ),
    )
    return results


@app.post("/v1/ask", response_model=AskResponse)
def ask_assistant(payload: AskRequest) -> AskResponse:
    if not payload.consent_given:
        raise HTTPException(
            status_code=400,
            detail="Explicit consent is required before processing your question.",
        )

    # Step 1 & 2: AI Privacy Firewall (PII Redaction + Injection + Urgent Safety)
    fw = inspect_and_redact(payload.question)

    if fw.urgent_escalation:
        return AskResponse(
            status="urgent_escalation",
            predicted_topic="emergency_escalation",
            language=payload.language,
            explanation=(
                "Your message may indicate immediate safety danger. Please prioritize safety "
                "and call Emergency 112 immediately, Women Helpline 181 (verify state availability), "
                "or NALSA Legal Aid Helpline 15100."
            ),
            redacted_pii_types=fw.redacted_types,
            sources=[
                SourceCitation(
                    title="NALSA Official Portal",
                    url="https://nalsa.gov.in/",
                    act_name="Legal Services Authorities Act, 1987",
                    last_verified_at="2026-12-26",
                    relevance_score=1.0,
                )
            ],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note="Automated AI assistance cannot handle live emergencies.",
        )

    if fw.injection_detected:
        return AskResponse(
            status="blocked_injection",
            predicted_topic="security_blocked",
            language=payload.language,
            explanation=(
                "This request was blocked by the NyayaSetu AI Privacy Firewall because it "
                "appears to attempt instruction override or unauthorized data access."
            ),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note="AI never accesses the Document Vault or private citizen files.",
        )

    # Step 3 & 4: Verified-Only Retrieval from Qdrant
    try:
        hits = _retrieve_verified(fw.sanitized_text, payload.language)
    except Exception as exc:
        return AskResponse(
            status="abstained",
            predicted_topic="service_unavailable",
            language=payload.language,
            explanation=(
                "Verified vector retrieval is currently offline. Please browse the Rights "
                "Awareness Centre directly or call NALSA Legal Aid Helpline 15100."
            ),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note=f"Retrieval subsystem unavailable ({type(exc).__name__}).",
        )

    min_score = float(os.getenv("MIN_RETRIEVAL_SCORE", "0.58"))
    if not hits or hits[0].score < min_score:
        return AskResponse(
            status="abstained",
            predicted_topic="out_of_scope",
            language=payload.language,
            explanation=(
                "I could not retrieve sufficiently reliable verified legal sources to answer "
                "this safely. Rather than guessing, please consult your district DLSA/TLSC "
                "or call NALSA Legal Aid Helpline 15100."
            ),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="low",
            uncertainty_note="Retrieval score fell below the safety abstention threshold.",
        )

    top = hits[0]
    p = top.payload or {}
    # Wrap untrusted context strictly for any downstream LLM synthesis call
    _ = wrap_untrusted_context([str((h.payload or {}).get("chunk_text", "")) for h in hits])

    citations = [
        SourceCitation(
            title=str((h.payload or {}).get("source_title", "Official Source")),
            url=str((h.payload or {}).get("source_url", "https://www.indiacode.nic.in/")),
            act_name=str((h.payload or {}).get("act_name", "")),
            last_verified_at=str((h.payload or {}).get("last_verified_at", "")),
            relevance_score=round(float(h.score), 3),
        )
        for h in hits
    ]

    conf: Literal["high", "medium", "low"] = (
        "high" if top.score >= 0.78 else "medium" if top.score >= 0.65 else "low"
    )

    return AskResponse(
        status="answered",
        predicted_topic=str(p.get("right_slug", "general")),
        language=payload.language,
        explanation=str(p.get("chunk_text", "")),
        redacted_pii_types=fw.redacted_types,
        sources=citations,
        suggested_checklist=list(p.get("documents", [])),
        confidence_level=conf,
        uncertainty_note=(
            "This response is grounded directly in retrieved verified legal text. "
            "Always confirm current amendments and eligibility with official authorities."
        ),
    )
