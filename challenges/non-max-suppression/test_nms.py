import unittest

from nms import iou, nms


def det(box, score, label="car"):
    return {"box": box, "score": score, "label": label}


class NmsTest(unittest.TestCase):
    def test_iou(self):
        self.assertEqual(iou([0, 0, 10, 10], [0, 0, 10, 10]), 1.0)
        self.assertEqual(iou([0, 0, 10, 10], [20, 20, 30, 30]), 0.0)
        self.assertEqual(iou([0, 0, 10, 10], [10, 0, 20, 10]), 0.0)
        self.assertAlmostEqual(iou([0, 0, 10, 10], [5, 0, 15, 10]), 1 / 3)

    def test_boxes_without_area(self):
        self.assertEqual(iou([1, 1, 1, 1], [1, 1, 1, 1]), 0.0)

    def test_keeps_the_most_confident_of_overlapping_boxes(self):
        weak, strong = det([0, 0, 10, 10], 0.4), det([1, 0, 11, 10], 0.9)
        self.assertEqual(nms([weak, strong]), [strong])

    def test_distant_boxes_all_survive_in_score_order(self):
        a, b = det([0, 0, 10, 10], 0.5), det([50, 50, 60, 60], 0.8)
        self.assertEqual(nms([a, b]), [b, a])

    def test_classes_do_not_suppress_each_other(self):
        car, person = det([0, 0, 10, 10], 0.9), det([0, 0, 10, 10], 0.8, "person")
        self.assertEqual(nms([car, person]), [car, person])

    def test_only_overlap_above_the_threshold_suppresses(self):
        a, b = det([0, 0, 10, 10], 0.9), det([0, 0, 10, 5], 0.8)
        self.assertEqual(len(nms([a, b], 0.5)), 2)
        self.assertEqual(len(nms([a, b], 0.49)), 1)


if __name__ == "__main__":
    unittest.main()
