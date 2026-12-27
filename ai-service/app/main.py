"""FastAPI RAG & AI Privacy Firewall service for NyayaSetu."""

from __future__ import annotations

import logging
import os
from functools import lru_cache
from typing import List, Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.firewall.privacy_firewall import inspect_and_redact
from app.generation.llm_client import generate_grounded_answer
from app.generation.localized_responses import (
    ABSTAIN_LOW_CONFIDENCE,
    ABSTAIN_RETRIEVAL_OFFLINE,
    BLOCKED_INJECTION_TEXT,
    DISCLAIMER_BY_LANG,
    URGENT_TEXT,
)

# Never log raw citizen questions or PII
logger = logging.getLogger("nyayasetu.ai")

app = FastAPI(
    title="NyayaSetu AI Legal Assistant Service",
    version="0.2.0",
    description="Privacy-first multilingual RAG service with cached embeddings, LLM generation, citation validation, PII redaction, and safe abstention.",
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
    generation_mode: Literal["llm_grounded", "retrieval_fallback", "none"] = "none"
    predicted_topic: str
    language: str
    explanation: str
    redacted_pii_types: List[str]
    sources: List[SourceCitation]
    suggested_checklist: List[str]
    confidence_level: Literal["high", "medium", "low", "none"]
    uncertainty_note: Optional[str]
    disclaimer: str


@lru_cache(maxsize=1)
def get_embedding_model(model_name: str):
    """Load multilingual embedding model ONCE and reuse across requests."""
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(model_name)


@lru_cache(maxsize=1)
def get_qdrant_client(url: str, api_key: Optional[str]):
    """Reuse Qdrant client connection across requests."""
    from qdrant_client import QdrantClient

    return QdrantClient(url=url, api_key=api_key or None)


def _retrieve_verified(query: str, language: str):
    """Retrieve strictly verified chunks from Qdrant using cached multilingual embeddings."""
    from qdrant_client.models import FieldCondition, Filter, MatchAny

    qdrant_url = os.getenv("QDRANT_URL", "http://127.0.0.1:6333")
    collection = os.getenv("QDRANT_COLLECTION", "nyayasetu_verified_legal_chunks")
    model_name = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-small")

    model = get_embedding_model(model_name)
    query_vec = model.encode(f"query: {query}", normalize_embeddings=True).tolist()

    client = get_qdrant_client(qdrant_url, os.getenv("QDRANT_API_KEY") or None)
    return client.search(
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


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "nyayasetu-ai-service",
        "version": "0.2.0",
        "llm_configured": bool(os.getenv("LLM_API_BASE_URL") and os.getenv("LLM_MODEL_NAME")),
        "qdrant_collection": os.getenv("QDRANT_COLLECTION", "nyayasetu_verified_legal_chunks"),
    }


@app.post("/v1/ask", response_model=AskResponse)
def ask_assistant(payload: AskRequest) -> AskResponse:
    if not payload.consent_given:
        raise HTTPException(
            status_code=400,
            detail="Explicit consent is required before processing your question.",
        )

    lang = payload.language
    disclaimer = DISCLAIMER_BY_LANG.get(lang, DISCLAIMER_BY_LANG["en"])

    # Step 1 & 2: AI Privacy Firewall (PII Redaction + Injection + Urgent Safety)
    fw = inspect_and_redact(payload.question)
    if fw.redacted_types:
        logger.info("pii_redacted types=%s", ",".join(fw.redacted_types))

    if fw.urgent_escalation:
        return AskResponse(
            status="urgent_escalation",
            generation_mode="none",
            predicted_topic="emergency_escalation",
            language=lang,
            explanation=URGENT_TEXT.get(lang, URGENT_TEXT["en"]),
            redacted_pii_types=fw.redacted_types,
            sources=[
                SourceCitation(
                    title="NALSA Official Portal",
                    url="https://nalsa.gov.in/",
                    act_name="Legal Services Authorities Act, 1987",
                    last_verified_at="2026-12-27",
                    relevance_score=1.0,
                )
            ],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note="Automated AI assistance cannot handle live emergencies.",
            disclaimer=disclaimer,
        )

    if fw.injection_detected:
        logger.warning("prompt_injection_blocked lang=%s", lang)
        return AskResponse(
            status="blocked_injection",
            generation_mode="none",
            predicted_topic="security_blocked",
            language=lang,
            explanation=BLOCKED_INJECTION_TEXT.get(lang, BLOCKED_INJECTION_TEXT["en"]),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note="AI never accesses the Document Vault or private citizen files.",
            disclaimer=disclaimer,
        )

    # Step 3 & 4: Verified-Only Retrieval from Qdrant (cached embeddings & client)
    try:
        hits = _retrieve_verified(fw.sanitized_text, lang)
    except Exception as exc:
        logger.warning("retrieval_unavailable err=%s", type(exc).__name__)
        return AskResponse(
            status="abstained",
            generation_mode="none",
            predicted_topic="service_unavailable",
            language=lang,
            explanation=ABSTAIN_RETRIEVAL_OFFLINE.get(lang, ABSTAIN_RETRIEVAL_OFFLINE["en"]),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="none",
            uncertainty_note=f"Retrieval subsystem unavailable ({type(exc).__name__}).",
            disclaimer=disclaimer,
        )

    min_score = float(os.getenv("MIN_RETRIEVAL_SCORE", "0.58"))
    if not hits or hits[0].score < min_score:
        return AskResponse(
            status="abstained",
            generation_mode="none",
            predicted_topic="out_of_scope",
            language=lang,
            explanation=ABSTAIN_LOW_CONFIDENCE.get(lang, ABSTAIN_LOW_CONFIDENCE["en"]),
            redacted_pii_types=fw.redacted_types,
            sources=[],
            suggested_checklist=[],
            confidence_level="low",
            uncertainty_note="Retrieval score fell below the safety abstention threshold.",
            disclaimer=disclaimer,
        )

    top = hits[0]
    p = top.payload or {}
    chunk_texts = [str((h.payload or {}).get("chunk_text", "")) for h in hits]
    allowed_urls = {str((h.payload or {}).get("source_url", "")) for h in hits}

    # Step 5: LLM Generation with <untrusted_context> + Citation Validation + Safe Fallback
    gen = generate_grounded_answer(
        sanitized_question=fw.sanitized_text,
        language=lang,
        retrieved_chunks=chunk_texts,
        allowed_source_urls=allowed_urls,
    )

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

    note = (
        "Note: Generated citation/guarantee check removed unverified claims; verify directly on official links."
        if gen.unsupported_claim_warning
        else (
            "Response synthesized from verified retrieved text via configured LLM. Always confirm current amendments."
            if gen.mode == "llm_grounded"
            else "LLM generator is not configured or unavailable — showing retrieved verified source text directly."
        )
    )

    return AskResponse(
        status="answered",
        generation_mode=gen.mode,  # type: ignore[arg-type]
        predicted_topic=str(p.get("right_slug", "general")),
        language=lang,
        explanation=gen.answer_text,
        redacted_pii_types=fw.redacted_types,
        sources=citations,
        suggested_checklist=list(p.get("documents", [])),
        confidence_level=conf,
        uncertainty_note=note,
        disclaimer=disclaimer,
    )
