import unittest

from chunker import chunk


def words(n):
    return " ".join(f"word{i}" for i in range(n))


class ChunkTest(unittest.TestCase):
    def test_never_splits_a_word_and_never_exceeds_the_limit(self):
        for part in chunk(words(95), 20, 5):
            self.assertLessEqual(len(part.split()), 20)
            self.assertTrue(all(w.startswith("word") and w[4:].isdigit() for w in part.split()), part)

    def test_neighbours_share_exactly_the_overlap_and_nothing_is_lost(self):
        for total in (1, 19, 20, 21, 35, 36, 95):
            parts = [p.split() for p in chunk(words(total), 20, 5)]
            for left, right in zip(parts, parts[1:]):
                self.assertEqual(left[-5:], right[:5])
            rebuilt = parts[0] + [w for p in parts[1:] for w in p[5:]]
            self.assertEqual(rebuilt, words(total).split(), total)

    def test_no_chunk_that_only_repeats_the_previous_one(self):
        self.assertEqual(len(chunk(words(20), 20, 5)), 1)
        self.assertEqual(len(chunk(words(35), 20, 5)), 2)

    def test_keeps_the_original_formatting(self):
        text = "  def f():\n      return 1\n"
        self.assertEqual(chunk(text, 50, 5), ["def f():\n      return 1"])

    def test_empty_and_invalid(self):
        self.assertEqual(chunk("   \n ", 10, 2), [])
        for max_words, overlap in ((0, 0), (10, 10), (10, -1)):
            with self.assertRaises(ValueError):
                chunk("a b c", max_words, overlap)


if __name__ == "__main__":
    unittest.main()
