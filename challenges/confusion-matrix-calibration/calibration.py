"""Expected Calibration Error (ECE) for binary classifiers (standard library only)."""


def expected_calibration_error(probs: list[float], labels: list[int], num_bins: int = 10) -> float:
    bins = [[] for _ in range(num_bins)]
    for p, y in zip(probs, labels):
        idx = int(p * num_bins)
        bins[idx].append((p, y))

    non_empty = [b for b in bins if b]
    total = 0.0
    for b in non_empty:
        avg_conf = sum(p for p, _ in b) / len(b)
        avg_acc = sum(y for _, y in b) / len(b)
        total += abs(avg_conf - avg_acc)
    return total / len(non_empty)
