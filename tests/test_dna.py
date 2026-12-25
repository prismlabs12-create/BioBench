import unittest

from bio.dna import (
    analyze_sequence,
    reverse_complement,
    transcribe_to_rna,
    validate_sequence,
)


class TestDNA(unittest.TestCase):

    def test_analysis(self):
        result = analyze_sequence("ATGC")
        self.assertEqual(result["length"], 4)
        self.assertEqual(result["counts"]["A"], 1)
        self.assertEqual(result["gc_content"], 50.0)

    def test_reverse_complement(self):
        self.assertEqual(reverse_complement("ATGC"), "GCAT")

    def test_transcription(self):
        self.assertEqual(transcribe_to_rna("ATGC"), "AUGC")

    def test_whitespace_and_case(self):
        self.assertEqual(validate_sequence("at gc"), "ATGC")

    def test_invalid_sequence(self):
        with self.assertRaises(ValueError):
            validate_sequence("ATGX")

    def test_empty_sequence(self):
        with self.assertRaises(ValueError):
            validate_sequence("")


if __name__ == "__main__":
    unittest.main()
