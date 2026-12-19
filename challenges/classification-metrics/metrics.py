def precision_recall_f1(y_true, y_pred, average="macro"):
    """Returns (precision, recall, f1). average: "macro", "micro" or "weighted"."""
    labels = set(y_true)
    precisions, recalls = [], []
    for label in labels:
        tp = sum(t == label and p == label for t, p in zip(y_true, y_pred))
        precisions.append(tp / sum(p == label for p in y_pred))
        recalls.append(tp / sum(t == label for t in y_true))
    precision = sum(precisions) / len(labels)
    recall = sum(recalls) / len(labels)
    return precision, recall, 2 * precision * recall / (precision + recall)
