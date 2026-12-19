import unittest

from metrics import precision_recall_f1

TRUE = [0, 0, 0, 0, 1, 1, 2]
PRED = [0, 0, 1, 1, 1, 0, 1]


class MetricsTest(unittest.TestCase):
    def check(self, got, want):
        for g, w in zip(got, want):
            self.assertAlmostEqual(g, w, places=9)

    def test_macro_averages_the_per_class_scores(self):
        self.check(precision_recall_f1(TRUE, PRED, "macro"), (11 / 36, 1 / 3, 19 / 63))

    def test_weighted_by_true_support(self):
        self.check(precision_recall_f1(TRUE, PRED, "weighted"), (19 / 42, 3 / 7, 62 / 147))

    def test_micro_equals_accuracy_for_single_label(self):
        self.check(precision_recall_f1(TRUE, PRED, "micro"), (3 / 7, 3 / 7, 3 / 7))

    def test_a_class_that_is_only_predicted_counts(self):
        self.check(precision_recall_f1(["a", "a"], ["a", "b"], "macro"), (0.5, 0.25, 1 / 3))

    def test_nothing_right_is_zero_not_a_crash(self):
        self.check(precision_recall_f1([1, 1], [0, 0], "macro"), (0.0, 0.0, 0.0))

    def test_bad_input_is_rejected(self):
        for args in (([1], [1, 0]), ([], []), ([1], [1], "median")):
            with self.assertRaises(ValueError):
                precision_recall_f1(*args)


if __name__ == "__main__":
    unittest.main()
