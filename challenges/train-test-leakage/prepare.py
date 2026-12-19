"""Split rows into train and test and standardise the feature."""
import random
import statistics


def prepare(rows, test_fraction=0.25, seed=0):
    """rows: dicts with user_id, x (float) and y. Returns (train, test, (mean, std))."""
    mean = statistics.fmean(r["x"] for r in rows)
    std = statistics.pstdev(r["x"] for r in rows)
    for r in rows:
        r["x"] = (r["x"] - mean) / std
    shuffled = list(rows)
    random.shuffle(shuffled)
    cut = int(len(shuffled) * test_fraction)
    return shuffled[cut:], shuffled[:cut], (mean, std)
