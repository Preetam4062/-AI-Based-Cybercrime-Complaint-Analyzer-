
import unittest

from risk_fusion_model import (
    WEIGHTS,
    calculate_risk,
)


class TestRiskFusionModel(unittest.TestCase):

    def setUp(self):
        # Fixed hypothetical inputs used only for unit testing.
        self.base_inputs = {
            "ml_attack_probability": 0.50,
            "cvss_score": 5.0,
            "vulnerability_assessed": True,
            "threat_intel_score": 0.50,
            "asset_criticality": "medium",
        }

    def test_weights_sum_to_one(self):
        self.assertAlmostEqual(sum(WEIGHTS.values()), 1.0)

    def test_complete_context_produces_complete_result(self):
        result = calculate_risk(**self.base_inputs)

        self.assertEqual(result["status"], "complete")
        self.assertIsNotNone(result["risk_level"])
        self.assertEqual(result["missing_context"], [])

    def test_score_is_within_range(self):
        result = calculate_risk(**self.base_inputs)

        self.assertGreaterEqual(result["risk_score"], 0)
        self.assertLessEqual(result["risk_score"], 100)

    def test_higher_detection_probability_increases_score(self):
        lower = calculate_risk(**self.base_inputs)

        inputs = dict(self.base_inputs)
        inputs["ml_attack_probability"] = 0.80
        higher = calculate_risk(**inputs)

        self.assertGreater(higher["risk_score"], lower["risk_score"])

    def test_higher_cvss_increases_score(self):
        lower = calculate_risk(**self.base_inputs)

        inputs = dict(self.base_inputs)
        inputs["cvss_score"] = 9.0
        higher = calculate_risk(**inputs)

        self.assertGreater(higher["risk_score"], lower["risk_score"])

    def test_stronger_threat_evidence_increases_score(self):
        lower = calculate_risk(**self.base_inputs)

        inputs = dict(self.base_inputs)
        inputs["threat_intel_score"] = 0.90
        higher = calculate_risk(**inputs)

        self.assertGreater(higher["risk_score"], lower["risk_score"])

    def test_higher_asset_criticality_increases_score(self):
        lower = calculate_risk(**self.base_inputs)

        inputs = dict(self.base_inputs)
        inputs["asset_criticality"] = "critical"
        higher = calculate_risk(**inputs)

        self.assertGreater(higher["risk_score"], lower["risk_score"])

    def test_missing_context_cannot_receive_definitive_priority(self):
        result = calculate_risk(
            ml_attack_probability=0.60,
            vulnerability_assessed=False,
            threat_intel_score=None,
            asset_criticality=None,
        )

        self.assertEqual(result["status"], "provisional")
        self.assertIsNone(result["risk_level"])
        self.assertGreater(len(result["missing_context"]), 0)

    def test_invalid_probability_is_rejected(self):
        inputs = dict(self.base_inputs)
        inputs["ml_attack_probability"] = 1.5

        with self.assertRaises(ValueError):
            calculate_risk(**inputs)

    def test_invalid_cvss_is_rejected(self):
        inputs = dict(self.base_inputs)
        inputs["cvss_score"] = 12.0

        with self.assertRaises(ValueError):
            calculate_risk(**inputs)

    def test_invalid_asset_category_is_rejected(self):
        inputs = dict(self.base_inputs)
        inputs["asset_criticality"] = "extreme"

        with self.assertRaises(ValueError):
            calculate_risk(**inputs)


if __name__ == "__main__":
    unittest.main(verbosity=2)