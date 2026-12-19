import copy
import statistics
import unittest

from prepare import prepare


def data(users=20, per_user=5):
    return [{"user_id": u, "x": float(u * 10 + i), "y": u % 2} for u in range(users) for i in range(per_user)]


class PrepareTest(unittest.TestCase):
    def test_no_user_is_in_both_splits(self):
        for seed in range(10):
            train, test, _ = prepare(data(), 0.25, seed)
            self.assertFalse({r["user_id"] for r in train} & {r["user_id"] for r in test})

    def test_sizes(self):
        train, test, _ = prepare(data(), 0.25, 1)
        self.assertEqual(len(train) + len(test), 100)
        self.assertGreaterEqual(len(test), 25)
        self.assertLessEqual(len(test), 29)

    def test_statistics_come_from_training_rows_only(self):
        rows = data()
        by_key = {(r["user_id"], r["x"]) for r in rows}
        train, test, (mean, std) = prepare(rows, 0.25, 2)
        raw_train = [r["x"] * std + mean for r in train]
        self.assertAlmostEqual(statistics.fmean(raw_train), mean, places=6)
        self.assertAlmostEqual(statistics.pstdev(raw_train), std, places=6)
        for r in test:
            self.assertIn((r["user_id"], round(r["x"] * std + mean, 6)), by_key)

    def test_input_is_not_changed_and_the_seed_decides_the_split(self):
        rows = data()
        before = copy.deepcopy(rows)
        first = prepare(rows, 0.25, 3)
        self.assertEqual(rows, before)
        self.assertEqual(first, prepare(rows, 0.25, 3))

    def test_constant_feature(self):
        rows = [{"user_id": u, "x": 4.0, "y": 0} for u in range(8)]
        train, _, _ = prepare(rows, 0.25, 0)
        self.assertEqual({r["x"] for r in train}, {0.0})


if __name__ == "__main__":
    unittest.main()
