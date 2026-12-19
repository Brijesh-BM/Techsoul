def iou(a, b):
    """Boxes are [x1, y1, x2, y2]."""
    width = min(a[2], b[2]) - max(a[0], b[0])
    height = min(a[3], b[3]) - max(a[1], b[1])
    inter = width * height
    area = lambda box: (box[2] - box[0]) * (box[3] - box[1])
    return inter / (area(a) + area(b) - inter)


def nms(detections, iou_threshold=0.5):
    """detections: dicts with box, score and label."""
    remaining = sorted(detections, key=lambda d: d["score"])
    kept = []
    while remaining:
        best = remaining.pop(0)
        kept.append(best)
        remaining = [d for d in remaining if iou(best["box"], d["box"]) < iou_threshold]
    return kept
