import math


def lr_at(step, total, warmup, base_lr):
    """Linear warmup, then cosine decay to zero at the last step."""
    if step <= warmup:
        return base_lr * step / warmup
    progress = (step - warmup) / (total - warmup)
    return base_lr * 0.5 * (1 + math.cos(math.pi * progress))


class EarlyStopping:
    def __init__(self, patience=3, min_delta=0.0):
        self.patience = patience
        self.min_delta = min_delta
        self.best = float("inf")
        self.best_weights = None
        self.bad = 0

    def step(self, loss, weights):
        """Record one validation loss. Returns True when training should stop."""
        if loss < self.best + self.min_delta:
            self.best = loss
            self.best_weights = weights
            self.bad = 0
        else:
            self.bad += 1
        return self.bad > self.patience
