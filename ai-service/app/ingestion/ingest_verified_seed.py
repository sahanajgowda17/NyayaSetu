"""Verified legal seed ingestion into Qdrant with strict source metadata & SHA-256 checksums."""

from __future__ import annotations

import hashlib
import json
import os
import uuid
from pathlib import Path
from typing import Any, Dict, List

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams
from sentence_transformers import SentenceTransformer

REPO_ROOT = Path(__file__).resolve().parents[3]
SEED_DIR = REPO_ROOT / "data" / "verified-seed"

QDRANT_URL = os.getenv("QDRANT_URL", "http://127.0.0.1:6333")
COLLECTION_NAME = os.getenv("QDRANT_COLLECTION", "nyayasetu_verified_legal_chunks")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-small")


def build_verified_chunks() -> List[Dict[str, Any]]:
    sources = {
        s["id"]: s
        for s in json.loads((SEED_DIR / "legal-sources.json").read_text(encoding="utf-8"))
    }
    rights = json.loads((SEED_DIR / "legal-rights.json").read_text(encoding="utf-8"))

    chunks: List[Dict[str, Any]] = []
    for right in rights:
        primary_src = sources[right["source_ids"][0]]
        for lang in ("en", "kn", "hi"):
            text_parts = [
                f"{right['title'][lang]} ({right['act_reference']})",
                right["summary"][lang],
                " ".join(right["provisions"]),
                right["applies_to"][lang],
                right["when_relevant"][lang],
                " ".join(right["next_steps"][lang]),
            ]
            chunk_text = "\n".join(part for part in text_parts if part.strip())
            sha256 = hashlib.sha256(chunk_text.encode("utf-8")).hexdigest()
            chunks.append(
                {
                    "id": str(uuid.uuid5(uuid.NAMESPACE_URL, f"{right['slug']}:{lang}:{sha256}")),
                    "text": chunk_text,
                    "payload": {
                        "right_slug": right["slug"],
                        "title": right["title"][lang],
                        "act_name": right["act_reference"],
                        "language": lang,
                        "source_id": primary_src["id"],
                        "source_title": primary_src["title"],
                        "source_url": primary_src["url"],
                        "last_verified_at": right["last_verified_at"],
                        "verification_status": right["verification_status"],
                        "content_sha256": sha256,
                        "chunk_text": chunk_text,
                        "documents": right["documents"][lang],
                    },
                }
            )
    return chunks


def ingest() -> None:
    chunks = build_verified_chunks()
    print(f"[ingest] Prepared {len(chunks)} verified multilingual chunks from {SEED_DIR}")

    model = SentenceTransformer(EMBEDDING_MODEL)
    dim = model.get_sentence_embedding_dimension()
    # E5 models expect "passage: " prefix for indexed passages
    vectors = model.encode(
        [f"passage: {c['text']}" for c in chunks],
        normalize_embeddings=True,
    )

    client = QdrantClient(url=QDRANT_URL, api_key=os.getenv("QDRANT_API_KEY") or None)
    if not client.collection_exists(COLLECTION_NAME):
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(size=dim, distance=Distance.COSINE),
        )

    points = [
        PointStruct(id=c["id"], vector=vec.tolist(), payload=c["payload"])
        for c, vec in zip(chunks, vectors)
    ]
    client.upsert(collection_name=COLLECTION_NAME, points=points)
    print(f"[ingest] Upserted {len(points)} vectors into Qdrant collection '{COLLECTION_NAME}'.")


if __name__ == "__main__":
    ingest()
