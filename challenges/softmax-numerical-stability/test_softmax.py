import math
import unittest

from softmax import cross_entropy_loss, softmax


class SoftmaxTest(unittest.TestCase):
    def test_large_positive_and_negative_logits_do_not_overflow(self):
        probs = softmax([1000.0, 1001.0, 1002.0])
        self.assertAlmostEqual(sum(probs), 1.0, places=9)
        self.assertTrue(all(math.isfinite(p) for p in probs))
        self.assertAlmostEqual(probs[2] / probs[1], math.e, places=9)

        low = softmax([-1000.0, -999.0])
        self.assertAlmostEqual(sum(low), 1.0, places=9)

    def test_cross_entropy_handles_extreme_wrong_prediction_without_inf(self):
        loss = cross_entropy_loss([1000.0, 0.0], 1)
        self.assertTrue(math.isfinite(loss))
        self.assertAlmostEqual(loss, 1000.0, places=6)

    def test_rejects_bad_inputs(self):
        with self.assertRaises(ValueError):
            softmax([])
        with self.assertRaises(ValueError):
            softmax([1.0, 2.0], temperature=0.0)
        with self.assertRaises(ValueError):
            softmax([1.0, 2.0], temperature=-0.5)
        with self.assertRaises(IndexError):
            cross_entropy_loss([1.0, 2.0], 5)


if __name__ == "__main__":
    unittest.main()
