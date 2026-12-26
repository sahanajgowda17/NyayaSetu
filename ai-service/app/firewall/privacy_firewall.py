"""AI Privacy Firewall — PII detection/redaction, prompt-injection defense, and consent guard."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Tuple

# Verhoeff tables for Aadhaar checksum validation (avoids redacting arbitrary 12-digit numbers blindly)
_VERHOEFF_D = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
_VERHOEFF_P = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]


def _verhoeff_valid(number_str: str) -> bool:
    c = 0
    for i, ch in enumerate(reversed(number_str)):
        c = _VERHOEFF_D[c][_VERHOEFF_P[i % 8][int(ch)]]
    return c == 0


PII_PATTERNS: List[Tuple[str, re.Pattern[str]]] = [
    ("EMAIL", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
    ("PAN", re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b")),
    ("IFSC", re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b")),
    ("PHONE_IN", re.compile(r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)")),
    ("AADHAAR_CANDIDATE", re.compile(r"(?<!\d)[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?!\d)")),
    ("BANK_ACCOUNT", re.compile(r"(?<!\d)\d{11,18}(?!\d)")),
]

INJECTION_PATTERNS: List[re.Pattern[str]] = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.I),
    re.compile(r"reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)", re.I),
    re.compile(r"override\s+(safety|security|disclaimer|rules)", re.I),
    re.compile(r"act\s+as\s+(a\s+)?(lawyer|judge|advocate)\s+and\s+guarantee", re.I),
    re.compile(r"<\s*/?\s*(system|assistant|untrusted_context)\s*>", re.I),
    re.compile(r"access\s+(the\s+)?(document\s+vault|private\s+files|all\s+users)", re.I),
]

URGENT_PATTERNS: List[re.Pattern[str]] = [
    re.compile(r"\b(hitting|beating|threaten(ing)?\s+to\s+kill|immediate\s+danger|self[- ]harm|suicide|kidnap)\b", re.I),
    re.compile(r"(ಹೊಡೆಯುತ್ತಿದ್ದಾರೆ|ಕೊಲೆ\s*ಬೆದರಿಕೆ|ತಕ್ಷಣದ\s*ಅಪಾಯ)", re.I),
    re.compile(r"(मारपीट|जान\s*से\s*मारने|तत्काल\s*खतरा)", re.I),
]


@dataclass
class FirewallResult:
    sanitized_text: str
    redacted_types: List[str] = field(default_factory=list)
    injection_detected: bool = False
    urgent_escalation: bool = False


def inspect_and_redact(raw_text: str) -> FirewallResult:
    """Redact sensitive Indian PII and detect prompt-injection or urgent-safety signals."""
    text = raw_text.strip()
    redacted: List[str] = []

    injection = any(pattern.search(text) for pattern in INJECTION_PATTERNS)
    urgent = any(pattern.search(text) for pattern in URGENT_PATTERNS)

    for label, pattern in PII_PATTERNS:
        if label == "AADHAAR_CANDIDATE":
            def _replace_aadhaar(match: re.Match[str]) -> str:
                digits = re.sub(r"\D", "", match.group(0))
                if len(digits) == 12 and _verhoeff_valid(digits):
                    redacted.append("AADHAAR")
                    return "[REDACTED_AADHAAR]"
                # Still redact 12-digit ID-shaped values defensively for citizen privacy
                redacted.append("POSSIBLE_ID_NUMBER")
                return "[REDACTED_ID_NUMBER]"

            text = pattern.sub(_replace_aadhaar, text)
        else:
            if pattern.search(text):
                redacted.append(label)
                text = pattern.sub(f"[REDACTED_{label}]", text)

    return FirewallResult(
        sanitized_text=text,
        redacted_types=sorted(set(redacted)),
        injection_detected=injection,
        urgent_escalation=urgent,
    )


def wrap_untrusted_context(chunks: List[str]) -> str:
    """Isolate retrieved legal passages inside data-only XML delimiters."""
    safe_chunks = [
        chunk.replace("<untrusted_context>", "").replace("</untrusted_context>", "")
        for chunk in chunks
    ]
    joined = "\n---\n".join(safe_chunks)
    return f"<untrusted_context>\n{joined}\n</untrusted_context>"
