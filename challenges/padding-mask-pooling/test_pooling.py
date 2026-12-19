import unittest

from pooling import collate, mean_pool


class PoolingTest(unittest.TestCase):
    def test_pads_to_the_longest_in_the_batch(self):
        ids, mask = collate([[5, 6], [7, 8, 9]], pad_id=0, max_len=8)
        self.assertEqual(ids, [[5, 6, 0], [7, 8, 9]])
        self.assertEqual(mask, [[1, 1, 0], [1, 1, 1]])

    def test_a_real_token_equal_to_the_pad_id_is_not_masked(self):
        _, mask = collate([[5, 0, 6], [1]], pad_id=0)
        self.assertEqual(mask, [[1, 1, 1], [1, 0, 0]])

    def test_truncation_keeps_the_end_token(self):
        ids, _ = collate([[101, 1, 2, 3, 4, 102]], max_len=4)
        self.assertEqual(ids, [[101, 1, 2, 102]])

    def test_padding_does_not_dilute_the_average(self):
        vectors = [[[2.0, 4.0], [4.0, 8.0], [100.0, 100.0]]]
        self.assertEqual(mean_pool(vectors, [[1, 1, 0]]), [[3.0, 6.0]])

    def test_a_fully_masked_sequence_is_zeros(self):
        self.assertEqual(mean_pool([[[9.0, 9.0]]], [[0]]), [[0.0, 0.0]])


if __name__ == "__main__":
    unittest.main()
