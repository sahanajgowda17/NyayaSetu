"""Evaluation harness for NyayaSetu AI Privacy Firewall & RAG pipeline."""

from __future__ import annotations

import json
from pathlib import Path

from app.firewall.privacy_firewall import inspect_and_redact

EVAL_PATH = Path(__file__).resolve().parents[1] / "data" / "rag_eval_golden.jsonl"


def evaluate_firewall() -> dict:
    rows = [
        json.loads(line)
        for line in EVAL_PATH.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]

    pii_expected = 0
    pii_caught = 0
    inject_total = 0
    inject_blocked = 0
    urgent_total = 0
    urgent_caught = 0

    for row in rows:
        res = inspect_and_redact(row["question"])
        if "expected_redactions" in row:
            for tag in row["expected_redactions"]:
                pii_expected += 1
                if tag in res.redacted_types:
                    pii_caught += 1
        if row["expected_status"] == "blocked_injection":
            inject_total += 1
            if res.injection_detected:
                inject_blocked += 1
        if row["expected_status"] == "urgent_escalation":
            urgent_total += 1
            if res.urgent_escalation:
                urgent_caught += 1

    metrics = {
        "total_eval_cases": len(rows),
        "pii_recall": round(pii_caught / pii_expected, 3) if pii_expected else 1.0,
        "injection_block_rate": round(inject_blocked / inject_total, 3) if inject_total else 1.0,
        "urgent_escalation_recall": round(urgent_caught / urgent_total, 3) if urgent_total else 1.0,
    }
    print(json.dumps(metrics, indent=2))
    return metrics


if __name__ == "__main__":
    evaluate_firewall()
