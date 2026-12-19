import unittest

from search import cosine_similarity, top_k_search


class CosineSearchTest(unittest.TestCase):
    def test_zero_vector_returns_zero_similarity_not_crash(self):
        self.assertEqual(cosine_similarity([0.0, 0.0], [1.0, 2.0]), 0.0)
        self.assertEqual(cosine_similarity([0.0, 0.0], [0.0, 0.0]), 0.0)

    def test_mismatched_dimensions_raise_value_error(self):
        with self.assertRaises(ValueError):
            cosine_similarity([1.0, 2.0], [1.0, 2.0, 3.0])

    def test_top_k_breaks_ties_deterministically_by_doc_id(self):
        docs = [("doc-b", [1.0, 0.0]), ("doc-a", [2.0, 0.0]), ("doc-c", [0.0, 1.0])]
        results = top_k_search([1.0, 0.0], docs, k=2)
        self.assertEqual([r[0] for r in results], ["doc-a", "doc-b"])
        self.assertAlmostEqual(results[0][1], 1.0, places=9)

    def test_non_positive_k_returns_empty_list(self):
        self.assertEqual(top_k_search([1.0, 0.0], [("a", [1.0, 0.0])], k=0), [])


if __name__ == "__main__":
    unittest.main()
