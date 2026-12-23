
"""
CyberSense Risk-Fusion Model - Prototype v0.1

Purpose:
Combine ML detection probability with vulnerability severity,
threat-intelligence evidence, and asset criticality.

IMPORTANT:
- This is an initial weighted-scoring baseline.
- The weights and thresholds are provisional.
- The demonstration below uses hypothetical inputs.
- This file does not modify existing CyberSense models.
- A high risk score is not a calibrated probability of loss.
"""

import json
import math


# ============================================================
# 1. PROVISIONAL MODEL CONFIGURATION
# ============================================================

WEIGHTS = {
    "ml_detection": 0.40,
    "vulnerability": 0.25,
    "threat_intelligence": 0.20,
    "asset_criticality": 0.15,
}

# Initial ordinal asset scale.
# These values are design assumptions, not measured quantities.
ASSET_CRITICALITY = {
    "low": 0.25,
    "medium": 0.50,
    "high": 0.75,
    "critical": 1.00,
}

# Provisional risk bands; these must be evaluated.
RISK_THRESHOLDS = {
    "critical": 80.0,
    "high": 60.0,
    "medium": 35.0,
}


# ============================================================
# 2. VALIDATE NUMERIC INPUTS
# ============================================================

def validate_number(name, value, minimum, maximum):
    """Validate that a value is numeric, finite, and in range."""

    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a numeric value.")

    value = float(value)

    if not math.isfinite(value):
        raise ValueError(f"{name} must be finite.")

    if not minimum <= value <= maximum:
        raise ValueError(
            f"{name} must be between {minimum} and {maximum}."
        )

    return value


# ============================================================
# 3. CALCULATE RISK
# ============================================================

def calculate_risk(
    ml_attack_probability,
    cvss_score=None,
    vulnerability_assessed=False,
    threat_intel_score=None,
    asset_criticality=None,
):
    """
    Calculate a provisional risk score from 0 to 100.

    Parameters
    ----------
    ml_attack_probability : float
        Random Forest attack probability, from 0 to 1.

    cvss_score : float or None
        Relevant CVSS score, from 0 to 10.
        None means no score was supplied.

    vulnerability_assessed : bool
        True means vulnerability checking was completed.
        If no relevant vulnerability was identified, its
        contribution is zero. If checking was not completed,
        the vulnerability input remains unknown.

    threat_intel_score : float or None
        Normalized evidence strength, from 0 to 1.
        0 means assessed with no matching evidence.
        None means the evidence is unknown or was not checked.
        Nonzero values must be justified by a defined matching
        and confidence-assessment procedure.

    asset_criticality : str or None
        One of low, medium, high, or critical.
        None means asset criticality is unknown.

    Returns
    -------
    dict
        Score, status, risk level when context is complete,
        factor contributions, and an explanation.
    """

    # The ML output is mandatory.
    ml_probability = validate_number(
        "ml_attack_probability",
        ml_attack_probability,
        0.0,
        1.0,
    )

    if not isinstance(vulnerability_assessed, bool):
        raise ValueError("vulnerability_assessed must be True or False.")

    factors = {
        "ml_detection": ml_probability,
        "vulnerability": None,
        "threat_intelligence": None,
        "asset_criticality": None,
    }

    # --------------------------------------------------------
    # Vulnerability evidence
    # --------------------------------------------------------

    if cvss_score is not None:
        cvss = validate_number("cvss_score", cvss_score, 0.0, 10.0)
        factors["vulnerability"] = cvss / 10.0

    elif vulnerability_assessed:
        # The relevant assessment was completed and no
        # applicable vulnerability was identified.
        factors["vulnerability"] = 0.0

    # Otherwise, vulnerability context is unknown.

    # --------------------------------------------------------
    # Threat-intelligence evidence
    # --------------------------------------------------------

    if threat_intel_score is not None:
        factors["threat_intelligence"] = validate_number(
            "threat_intel_score",
            threat_intel_score,
            0.0,
            1.0,
        )

    # None means unknown, not a confirmed absence of a threat.

    # --------------------------------------------------------
    # Asset criticality
    # --------------------------------------------------------

    if asset_criticality is not None:
        if not isinstance(asset_criticality, str):
            raise ValueError(
                "asset_criticality must be a string or None."
            )

        asset_level = asset_criticality.strip().lower()

        if asset_level not in ASSET_CRITICALITY:
            raise ValueError(
                "asset_criticality must be low, medium, high, "
                "critical, or None."
            )

        factors["asset_criticality"] = ASSET_CRITICALITY[asset_level]

    # --------------------------------------------------------
    # Determine evidence completeness
    # --------------------------------------------------------

    missing_context = [
        name for name, value in factors.items()
        if value is None
    ]

    available_factors = {
        name: value
        for name, value in factors.items()
        if value is not None
    }

    available_weight = sum(
        WEIGHTS[name] for name in available_factors
    )

    weighted_total = sum(
        WEIGHTS[name] * value
        for name, value in available_factors.items()
    )

    # Renormalize weights only to produce a provisional score
    # when some contextual evidence is unavailable.
    risk_score = 100.0 * weighted_total / available_weight

    complete = len(missing_context) == 0

    if complete:
        if risk_score >= RISK_THRESHOLDS["critical"]:
            risk_level = "CRITICAL"
        elif risk_score >= RISK_THRESHOLDS["high"]:
            risk_level = "HIGH"
        elif risk_score >= RISK_THRESHOLDS["medium"]:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        recommendation = {
            "CRITICAL": (
                "Urgent security-team review; verify evidence "
                "and determine appropriate containment."
            ),
            "HIGH": (
                "Prioritize investigation and validate affected "
                "systems and potential impact."
            ),
            "MEDIUM": (
                "Investigate and gather supporting evidence."
            ),
            "LOW": (
                "Continue monitoring and retain relevant evidence."
            ),
        }[risk_level]

        status = "complete"
    else:
        # Do not assign a definitive priority when context is missing.
        risk_level = None
        recommendation = (
            "Provisional score only. Collect or verify the missing "
            "context before assigning a definitive incident priority."
        )
        status = "provisional"

    return {
        "model_version": "0.1-weighted-baseline",
        "risk_score": round(risk_score, 2),
        "risk_level": risk_level,
        "status": status,
        "missing_context": missing_context,
        "factor_scores": {
            name: (
                round(value, 4)
                if value is not None
                else None
            )
            for name, value in factors.items()
        },
        "configured_weights": WEIGHTS.copy(),
        "weight_coverage_percent": round(
            available_weight * 100.0, 2
        ),
        "recommendation": recommendation,
    }


# ============================================================
# 4. BASIC SMOKE TEST
# ============================================================

if __name__ == "__main__":
    print("=" * 65)
    print("CYBERSENSE RISK-FUSION MODEL - PROTOTYPE")
    print("=" * 65)

    print(
        "\nDEMONSTRATION ONLY: the following inputs are hypothetical. "
        "They are not research results."
    )

    example = calculate_risk(
        ml_attack_probability=0.83,
        cvss_score=9.8,
        vulnerability_assessed=True,
        threat_intel_score=0.80,
        asset_criticality="critical",
    )

    print("\nExample result:")
    print(json.dumps(example, indent=4))

    # Check incomplete-context handling.
    incomplete_example = calculate_risk(
        ml_attack_probability=0.60,
        vulnerability_assessed=False,
        threat_intel_score=None,
        asset_criticality=None,
    )

    assert incomplete_example["status"] == "provisional"
    assert incomplete_example["risk_level"] is None

    print("\nIncomplete-context check passed.")
    print("No existing model or application files were modified.")