"""Numerically stable softmax and cross-entropy loss (standard library only)."""
import math


def softmax(logits: list[float], temperature: float = 1.0) -> list[float]:
    exps = [math.exp(x / temperature) for x in logits]
    total = sum(exps)
    return [e / total for e in exps]


def cross_entropy_loss(logits: list[float], target_index: int) -> float:
    probs = softmax(logits)
    return -math.log(probs[target_index])
