import math
import unittest

from model import log_loss, sigmoid, train


def predict(w, b, x):
    return sigmoid(sum(wi * xi for wi, xi in zip(w, x)) + b)


class ModelTest(unittest.TestCase):
    def test_sigmoid_is_stable_at_extremes(self):
        self.assertAlmostEqual(sigmoid(-1000), 0.0)
        self.assertAlmostEqual(sigmoid(1000), 1.0)
        self.assertEqual(sigmoid(0), 0.5)

    def test_loss_is_finite_for_confident_predictions(self):
        self.assertAlmostEqual(log_loss([1, 0], [1.0, 0.0]), 0.0, places=6)
        self.assertTrue(math.isfinite(log_loss([1], [0.0])))
        self.assertGreater(log_loss([1], [0.0]), 10)

    def test_learns_a_boundary_away_from_zero(self):
        X = [[x / 2] for x in range(0, 20)]
        y = [int(x[0] > 6) for x in X]
        w, b = train(X, y, lr=0.3, epochs=3000)
        correct = sum((predict(w, b, x) > 0.5) == bool(t) for x, t in zip(X, y))
        self.assertEqual(correct, len(X))

    def test_l2_shrinks_weights_but_not_the_bias(self):
        X = [[1.0], [-1.0], [1.0], [-1.0]]
        plain, _ = train(X, [1, 0, 1, 0])
        small, _ = train(X, [1, 0, 1, 0], l2=1.0)
        self.assertLess(abs(small[0]), abs(plain[0]))
        _, bias = train(X, [1, 1, 1, 1], l2=5.0)
        self.assertGreater(bias, 1.0)


if __name__ == "__main__":
    unittest.main()
