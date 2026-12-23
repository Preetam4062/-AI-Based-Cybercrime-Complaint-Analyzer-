
"""
CyberSense: Preliminary Priority Review Draft

Creates transparent, rule-based priority suggestions for the
50-case synthetic pilot. Suggestions are NOT human review labels.

The original review pack and private mapping key are not modified.
"""

from pathlib import Path
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent / "scenario_pilot_data"

INPUT_FILE = DATA_DIR / "reference_priority_review_pack_single_50.csv"
OUTPUT_CSV = DATA_DIR / "review_pack_single_50_ai_draft.csv"
OUTPUT_EXCEL = DATA_DIR / "review_pack_single_50_ai_draft.xlsx"


def number(value, default=0.0):
    """Convert a value to a number safely."""
    try:
        result = float(value)
        return result if pd.notna(result) else default
    except (TypeError, ValueError):
        return default


def text(value):
    """Return cleaned text, or an empty string."""
    if pd.isna(value):
        return ""
    return str(value).strip()


def draft_priority(row):
    """
    Produce a transparent preliminary urgency suggestion.
    These thresholds are heuristic, not clinically or operationally
    validated and not a substitute for a human assessment.
    """
    score = 0.0
    evidence = []
    cautions = []

    severity = text(row.get("reported_severity")).lower()
    alert_type = text(row.get("alert_type")).lower()
    asset_type = text(row.get("asset_type")).lower()
    criticality = number(row.get("asset_criticality"))
    off_hours = number(row.get("off_hours"))
    auth_failures = number(row.get("auth_failures"))
    anomaly = number(row.get("process_anomaly_score"))
    network = number(row.get("network_volume_mb"))
    ioc = text(row.get("matched_ioc"))
    cti_relevance = number(row.get("cti_relevance"))
    cti_tactic = text(row.get("cti_tactic"))
    cti_confidence = number(row.get("cti_confidence"))

    # Reported severity is one signal, not proof of compromise.
    severity_points = {
        "critical": 3.0,
        "high": 2.0,
        "medium": 1.0,
        "low": 0.0,
    }
    if severity in severity_points:
        score += severity_points[severity]
        evidence.append(f"reported_severity={severity}")
    else:
        cautions.append("reported severity missing or unrecognized")

    # Asset importance affects potential impact, not attack certainty.
    if criticality >= 0.85:
        score += 1.5
        evidence.append(f"high asset criticality ({criticality:.3f})")
    elif criticality >= 0.65:
        score += 1.0
        evidence.append(f"elevated asset criticality ({criticality:.3f})")
    elif criticality > 0:
        evidence.append(f"asset criticality={criticality:.3f}")
    else:
        cautions.append("asset criticality unavailable or zero")

    # Add weight for clear behavioral signals.
    if anomaly >= 0.80:
        score += 2.0
        evidence.append(f"high process anomaly score ({anomaly:.3f})")
    elif anomaly >= 0.50:
        score += 1.0
        evidence.append(f"moderate process anomaly score ({anomaly:.3f})")
    elif anomaly > 0:
        evidence.append(f"process anomaly score={anomaly:.3f}")
    else:
        cautions.append("no strong process anomaly score recorded")

    if auth_failures >= 10:
        score += 1.5
        evidence.append(f"many authentication failures ({auth_failures:g})")
    elif auth_failures >= 5:
        score += 0.75
        evidence.append(f"multiple authentication failures ({auth_failures:g})")
    elif auth_failures > 0:
        evidence.append(f"authentication failures={auth_failures:g}")

    if off_hours == 1:
        score += 0.5
        evidence.append("activity recorded outside normal hours")

    # CTI is contextual evidence; an IOC match alone does not prove attack.
    if ioc:
        score += 0.75
        evidence.append("matched IOC recorded")
        if cti_relevance >= 0.75:
            score += 0.75
            evidence.append(f"high CTI relevance ({cti_relevance:.3f})")
        elif cti_relevance > 0:
            evidence.append(f"CTI relevance={cti_relevance:.3f}")

        if cti_tactic:
            evidence.append(f"CTI tactic={cti_tactic}")
        if cti_confidence > 0:
            evidence.append(f"CTI confidence={cti_confidence:g}")
        cautions.append(
            "synthetic IOC association is not proof of compromise"
        )
    else:
        evidence.append("no matched IOC recorded")

    # Alert type provides context, not independent proof.
    suspicious_terms = (
        "ransomware", "malware", "credential_theft",
        "privilege_escalation", "data_exfiltration",
        "suspicious_powershell", "command_and_control",
    )
    if any(term in alert_type for term in suspicious_terms):
        score += 0.75
        evidence.append(f"potentially concerning alert type={alert_type}")
    elif alert_type:
        evidence.append(f"alert type={alert_type}")
    else:
        cautions.append("alert type unavailable")

    # Unusually large network volume is context-dependent.
    # Without a baseline, do not score it automatically.
    if network > 0:
        evidence.append(f"network volume={network:.2f} MB")
        cautions.append(
            "network volume needs a baseline to determine whether it is unusual"
        )

    # Heuristic bands for a draft only.
    if score >= 6.0:
        priority = "P1"
    elif score >= 4.0:
        priority = "P2"
    elif score >= 2.0:
        priority = "P3"
    else:
        priority = "P4"

    # Confidence refers to evidence completeness, not attack probability.
    available = [
        bool(severity),
        bool(alert_type),
        criticality > 0,
        bool(text(row.get("process_anomaly_score"))),
        bool(text(row.get("auth_failures"))),
    ]
    completeness = sum(available) / len(available)

    if completeness >= 0.8 and len(evidence) >= 4:
        confidence = "Medium"
    else:
        confidence = "Low"

    rationale = (
        f"Preliminary {priority} suggestion based on a heuristic score "
        f"of {score:.2f}. Considered: "
        + "; ".join(evidence)
        + ". This is a draft urgency assessment, not confirmation "
          "that an attack occurred."
    )

    if cautions:
        rationale += " Limitations: " + "; ".join(cautions) + "."

    fields = [
        "reported_severity", "alert_type", "asset_type",
        "asset_criticality", "off_hours", "auth_failures",
        "process_anomaly_score", "network_volume_mb",
        "matched_ioc", "cti_relevance", "cti_tactic",
        "cti_confidence",
    ]
    fields_used = [
        field for field in fields
        if text(row.get(field))
    ]

    return pd.Series({
        "draft_score_heuristic": round(score, 2),
        "ai_suggested_priority": priority,
        "ai_draft_rationale": rationale,
        "ai_evidence_fields_used": "; ".join(fields_used),
        "ai_suggested_confidence": confidence,
        "human_confirmed_priority": "",
        "human_review_notes": "",
    })


def main():
    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Input file not found: {INPUT_FILE}\n"
            "Check that the 50-case review pack exists."
        )

    review = pd.read_csv(INPUT_FILE, dtype={"case_id": str})

    required = {
        "case_id", "reported_severity", "alert_type",
        "asset_criticality", "reference_priority",
    }
    missing = required - set(review.columns)
    if missing:
        raise ValueError(f"Review pack is missing columns: {sorted(missing)}")

    if review["case_id"].duplicated().any():
        raise ValueError("Duplicate case IDs found.")

    # Keep the official human-review fields untouched.
    draft = review.copy()
    suggestions = draft.apply(draft_priority, axis=1)

    for column in suggestions.columns:
        draft[column] = suggestions[column]

    # Explicit provenance and human-verification fields.
    draft["draft_source"] = "Rule-based preliminary suggestion"
    draft["human_verification_status"] = "Not yet reviewed"

    draft.to_csv(OUTPUT_CSV, index=False, encoding="utf-8-sig")

    print(f"Cases prepared: {len(draft)}")
    print("\nSuggested priority counts:")
    print(draft["ai_suggested_priority"].value_counts().sort_index())
    print(f"\nCSV saved: {OUTPUT_CSV}")

    try:
        with pd.ExcelWriter(OUTPUT_EXCEL, engine="openpyxl") as writer:
            draft.to_excel(writer, index=False, sheet_name="Draft Review")
            sheet = writer.sheets["Draft Review"]
            sheet.freeze_panes = "A2"
            sheet.auto_filter.ref = sheet.dimensions

            for column_cells in sheet.columns:
                letter = column_cells[0].column_letter
                header = str(column_cells[0].value)
                if header in {
                    "ai_draft_rationale", "ai_evidence_fields_used",
                    "human_review_notes",
                }:
                    sheet.column_dimensions[letter].width = 55
                elif header in {
                    "case_id", "ai_suggested_priority",
                    "human_confirmed_priority",
                    "human_verification_status",
                }:
                    sheet.column_dimensions[letter].width = 25
                else:
                    sheet.column_dimensions[letter].width = min(
                        max(len(header) + 2, 14), 28
                    )

        print(f"Excel saved: {OUTPUT_EXCEL}")
    except ImportError:
        print("Excel export unavailable: install openpyxl to create .xlsx.")

    print(
        "\nIMPORTANT: These are heuristic suggestions, not human labels. "
        "Review them before using them in research evaluation."
    )


if __name__ == "__main__":
    main()