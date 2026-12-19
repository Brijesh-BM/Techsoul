import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def log_loss(y_true, probabilities):
    return -sum(y * math.log(p) + (1 - y) * math.log(1 - p) for y, p in zip(y_true, probabilities)) / len(y_true)


def train(X, y, lr=0.1, epochs=500, l2=0.0):
    """Batch gradient descent. Returns (weights, bias)."""
    w, b = [0.0] * len(X[0]), 0.0
    for _ in range(epochs):
        errors = [sigmoid(sum(wi * xi for wi, xi in zip(w, x)) + b) - t for x, t in zip(X, y)]
        for j in range(len(w)):
            grad = sum(e * x[j] for e, x in zip(errors, X)) / len(X)
            w[j] += lr * (grad + l2 * w[j])
    return w, b
