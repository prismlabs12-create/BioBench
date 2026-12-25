import unittest

from bio.protein import CODON_TABLE, translate_sequence


class TestProteinTranslation(unittest.TestCase):

    def test_all_64_codons(self):
        self.assertEqual(len(CODON_TABLE), 64)

    def test_known_translation(self):
        self.assertEqual(
            translate_sequence("ATGGCTTTTTAA"),
            "MAF*"
        )

    def test_stop_codons(self):
        self.assertEqual(translate_sequence("TAATAGTGA"), "*")
        self.assertEqual(translate_sequence("ATGGCTTTTT AAGCT"), "MAF*")

    def test_multiple_amino_acids(self):
        self.assertEqual(
            translate_sequence("ATGGTTGGT"),
            "MVG"
        )

    def test_invalid_sequence(self):
        with self.assertRaises(ValueError):
            translate_sequence("ATGX")

    def test_incomplete_codon(self):
        with self.assertRaises(ValueError):
            translate_sequence("ATGG")

    def test_empty_sequence(self):
        with self.assertRaises(ValueError):
            translate_sequence("")


if __name__ == "__main__":
    unittest.main()
