"""Top-k cosine similarity search over embedding vectors (standard library only)."""
import math


def cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    return dot / (norm_a * norm_b)


def top_k_search(query: list[float], docs: list[tuple[str, list[float]]], k: int) -> list[tuple[str, float]]:
    scored = [(doc_id, cosine_similarity(query, vec)) for doc_id, vec in docs]
    scored.sort(key=lambda item: item[1], reverse=True)
    return scored[:k]
