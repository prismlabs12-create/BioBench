import unittest

from lab.calculations import molarity, dilution, required_mass


class TestLabCalculations(unittest.TestCase):

    def test_molarity(self):
        self.assertAlmostEqual(molarity(5.844, 58.44, 1), 0.1)

    def test_dilution(self):
        result = dilution(1.0, 0.1, 0.5)
        self.assertAlmostEqual(result["stock_volume_l"], 0.05)
        self.assertAlmostEqual(result["diluent_volume_l"], 0.45)

    def test_required_mass(self):
        self.assertAlmostEqual(required_mass(0.1, 58.44, 1), 5.844)

    def test_invalid_molarity(self):
        with self.assertRaises(ValueError):
            molarity(5, 58.44, 0)

    def test_invalid_dilution(self):
        with self.assertRaises(ValueError):
            dilution(0.1, 1.0, 0.5)

    def test_invalid_mass(self):
        with self.assertRaises(ValueError):
            required_mass(-0.1, 58.44, 1)


if __name__ == "__main__":
    unittest.main()
