import unittest

from train import EarlyStopping, lr_at


class ScheduleTest(unittest.TestCase):
    def test_warmup_is_never_zero_and_reaches_the_base_rate(self):
        rates = [lr_at(s, 10, 4, 1.0) for s in range(4)]
        self.assertEqual(rates, [0.25, 0.5, 0.75, 1.0])

    def test_decay_ends_at_zero_on_the_last_step(self):
        self.assertAlmostEqual(lr_at(4, 10, 4, 1.0), 1.0)
        self.assertAlmostEqual(lr_at(9, 10, 4, 1.0), 0.0)

    def test_without_warmup(self):
        self.assertAlmostEqual(lr_at(0, 5, 0, 2.0), 2.0)

    def test_one_step_after_warmup(self):
        self.assertAlmostEqual(lr_at(3, 4, 3, 1.0), 1.0)


class EarlyStoppingTest(unittest.TestCase):
    def test_stops_after_exactly_patience_bad_epochs(self):
        stop = EarlyStopping(patience=2)
        self.assertEqual([stop.step(x, {}) for x in (1.0, 1.1, 1.2)], [False, False, True])

    def test_tiny_improvements_do_not_count(self):
        stop = EarlyStopping(patience=2, min_delta=0.1)
        self.assertEqual([stop.step(x, {}) for x in (1.0, 0.95, 0.96)], [False, False, True])

    def test_best_weights_are_a_snapshot(self):
        weights = {"w": [1.0, 2.0]}
        stop = EarlyStopping()
        stop.step(0.5, weights)
        weights["w"][0] = 99.0
        stop.step(0.9, weights)
        self.assertEqual(stop.best_weights, {"w": [1.0, 2.0]})


if __name__ == "__main__":
    unittest.main()
