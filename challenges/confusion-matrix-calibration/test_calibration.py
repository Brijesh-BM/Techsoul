import unittest

from calibration import expected_calibration_error


class CalibrationTest(unittest.TestCase):
    def test_probability_one_lands_in_last_bin_without_index_error(self):
        ece = expected_calibration_error([1.0, 1.0, 0.0], [1, 1, 0], num_bins=5)
        self.assertAlmostEqual(ece, 0.0, places=9)

    def test_weights_bins_by_sample_count_not_equally(self):
        # Bin 0 (0.0-0.5): 3 samples, p=0.2, y=[0,0,0] -> gap 0.2, weight 3/4
        # Bin 1 (0.5-1.0): 1 sample, p=0.8, y=[0] -> gap 0.8, weight 1/4
        # Weighted ECE = 0.2 * 0.75 + 0.8 * 0.25 = 0.35 (equal avg would wrongly give 0.5)
        ece = expected_calibration_error([0.2, 0.2, 0.2, 0.8], [0, 0, 0, 0], num_bins=2)
        self.assertAlmostEqual(ece, 0.35, places=9)

    def test_rejects_bad_inputs(self):
        for args in (([], []), ([0.5], [0, 1]), ([1.2], [1]), ([-0.1], [0]), ([0.5], [1], 0)):
            with self.assertRaises(ValueError):
                expected_calibration_error(*args)


if __name__ == "__main__":
    unittest.main()
