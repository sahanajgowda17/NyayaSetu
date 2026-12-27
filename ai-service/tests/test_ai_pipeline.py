"""Expanded Phase 2 tests for citation validation, LLM fallback, and multilingual safety responses."""

from app.generation.llm_client import generate_grounded_answer, validate_citations
from app.generation.localized_responses import (
    ABSTAIN_LOW_CONFIDENCE,
    BLOCKED_INJECTION_TEXT,
    DISCLAIMER_BY_LANG,
    URGENT_TEXT,
)


def test_citation_validator_keeps_retrieved_urls_and_strips_invented_urls():
    text = (
        "See official portal https://nalsa.gov.in/ and fake link https://evil-fake-law.example/sec999."
    )
    cleaned, dropped, warning = validate_citations(text, {"https://nalsa.gov.in/"})
    assert "https://nalsa.gov.in/" in cleaned
    assert "evil-fake-law.example" not in cleaned
    assert dropped == ["https://evil-fake-law.example/sec999"]
    assert warning is True


def test_citation_validator_flags_guaranteed_outcome_claims():
    text = "You will definitely win this case in court."
    _cleaned, _dropped, warning = validate_citations(text, set())
    assert warning is True


def test_llm_fallback_when_env_unconfigured(monkeypatch):
    monkeypatch.delenv("LLM_API_BASE_URL", raising=False)
    monkeypatch.delenv("LLM_MODEL_NAME", raising=False)
    res = generate_grounded_answer(
        sanitized_question="How to file RTI?",
        language="en",
        retrieved_chunks=["Verified RTI Act, 2005 passage."],
        allowed_source_urls={"https://www.indiacode.nic.in/"},
    )
    assert res.mode == "retrieval_fallback"
    assert "RTI Act, 2005" in res.answer_text


def test_localized_safety_responses_exist_for_en_kn_hi():
    for lang in ("en", "kn", "hi"):
        assert len(URGENT_TEXT[lang]) > 10
        assert len(BLOCKED_INJECTION_TEXT[lang]) > 10
        assert len(ABSTAIN_LOW_CONFIDENCE[lang]) > 10
        assert len(DISCLAIMER_BY_LANG[lang]) > 10
