
import json
import re
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import cohen_kappa_score


# ============================================================
# CYBERSENSE: LOCAL REVIEW AGREEMENT ANALYSIS
# No review files are uploaded or transmitted.
# ============================================================

DATA_DIR = Path("scenario_pilot_data")

FILE_A = DATA_DIR / "review_pack_A_completed.csv"
FILE_B = DATA_DIR / "review_pack_B_completed.csv"

DISAGREEMENTS_FILE = (
    DATA_DIR / "review_disagreements_for_adjudication.csv"
)
MISSING_FILE = DATA_DIR / "review_cases_needing_completion.csv"
SUMMARY_FILE = DATA_DIR / "review_agreement_summary.json"

PRIORITIES = ["P1", "P2", "P3", "P4"]


def normalize_priority(value):
    """Normalize entries such as 'P1' or 'P1 - Critical'."""

    if pd.isna(value) or not str(value).strip():
        return None

    match = re.search(
        r"\b(P[1-4])\b",
        str(value).strip().upper()
    )

    if not match:
        raise ValueError(
            f"Invalid priority value: {value!r}. "
            "Use P1, P2, P3, or P4."
        )

    return match.group(1)


def read_review(path, reviewer):
    if not path.exists():
        raise FileNotFoundError(
            f"Completed review not found: {path}\n"
            "Save both completed reviewer CSV files in "
            "scenario_pilot_data using the expected filenames."
        )

    df = pd.read_csv(path, dtype={"case_id": str})
    df.columns = df.columns.str.strip()

    required = {
        "case_id",
        "reference_priority",
        "reviewer_rationale",
        "evidence_fields_used",
    }

    missing = required - set(df.columns)

    if missing:
        raise ValueError(
            f"{path.name} is missing columns: {sorted(missing)}"
        )

    if df["case_id"].isna().any():
        raise ValueError(f"{path.name} has missing case IDs.")

    if df["case_id"].duplicated().any():
        raise ValueError(f"{path.name} has duplicate case IDs.")

    # Normalize priorities while preserving the original text separately.
    df[f"priority_{reviewer}"] = df["reference_priority"].apply(
        normalize_priority
    )

    rename = {
        "reviewer_rationale": f"rationale_{reviewer}",
        "evidence_fields_used": f"evidence_{reviewer}",
        "reviewer_confidence": f"confidence_{reviewer}",
        "reviewer_id": f"reviewer_id_{reviewer}",
        "review_date": f"review_date_{reviewer}",
    }

    available_rename = {
        old: new for old, new in rename.items()
        if old in df.columns
    }

    return df[
        ["case_id", f"priority_{reviewer}"]
        + list(available_rename.keys())
    ].rename(columns=available_rename)


def main():
    print("=" * 65)
    print("CYBERSENSE - REVIEW AGREEMENT SUMMARY")
    print("All analysis stays local on this computer.")
    print("=" * 65)

    a = read_review(FILE_A, "A")
    b = read_review(FILE_B, "B")

    print("\nCases in reviewer A file:", len(a))
    print("Cases in reviewer B file:", len(b))

    merged = a.merge(
        b,
        on="case_id",
        how="outer",
        indicator=True,
        validate="one_to_one",
    )

    unmatched = merged["_merge"] != "both"

    if unmatched.any():
        print(
            "\nWARNING: Some case IDs do not appear in both files:",
            int(unmatched.sum()),
        )
    else:
        print("Case IDs match across both reviewer files.")

    matched = merged.loc[
        merged["_merge"] == "both"
    ].copy()

    complete = matched[
        matched["priority_A"].notna()
        & matched["priority_B"].notna()
    ].copy()

    incomplete = matched[
        matched["priority_A"].isna()
        | matched["priority_B"].isna()
    ].copy()

    print("\nCases present in both files:", len(matched))
    print("Cases with both priorities completed:", len(complete))
    print("Cases still needing a priority:", len(incomplete))

    if len(incomplete):
        incomplete.to_csv(MISSING_FILE, index=False)
        print("Incomplete-case report:", MISSING_FILE)

    if complete.empty:
        print(
            "\nNo cases have two completed priorities yet. "
            "Complete the reviews and run this script again."
        )
        return

    exact_agreement = float(
        (
            complete["priority_A"]
            == complete["priority_B"]
        ).mean()
    )

    linear_kappa = cohen_kappa_score(
        complete["priority_A"],
        complete["priority_B"],
        labels=PRIORITIES,
        weights="linear",
    )

    quadratic_kappa = cohen_kappa_score(
        complete["priority_A"],
        complete["priority_B"],
        labels=PRIORITIES,
        weights="quadratic",
    )

    print("\n" + "=" * 65)
    print("AGREEMENT RESULTS")
    print("=" * 65)

    print(f"Exact agreement: {exact_agreement:.2%}")
    print(f"Linear weighted Cohen's kappa: {linear_kappa:.4f}")
    print(f"Quadratic weighted Cohen's kappa: {quadratic_kappa:.4f}")

    print("\nReviewer A priority distribution:")
    print(
        complete["priority_A"]
        .value_counts()
        .reindex(PRIORITIES, fill_value=0)
        .to_string()
    )

    print("\nReviewer B priority distribution:")
    print(
        complete["priority_B"]
        .value_counts()
        .reindex(PRIORITIES, fill_value=0)
        .to_string()
    )

    disagreements = complete[
        complete["priority_A"] != complete["priority_B"]
    ].copy()

    print("\nDisagreements requiring adjudication:", len(disagreements))

    if not disagreements.empty:
        # Deliberately exclude original alert IDs and all model scores.
        base_columns = ["case_id", "priority_A", "priority_B"]

        extra_columns = [
            column for column in [
                "rationale_A",
                "rationale_B",
                "evidence_A",
                "evidence_B",
                "confidence_A",
                "confidence_B",
            ]
            if column in disagreements.columns
        ]

        adjudication = disagreements[
            base_columns + extra_columns
        ].copy()

        adjudication["final_reference_priority"] = ""
        adjudication["adjudication_rationale"] = ""

        adjudication.to_csv(
            DISAGREEMENTS_FILE,
            index=False,
            encoding="utf-8-sig",
        )

        print("Adjudication worksheet:", DISAGREEMENTS_FILE)
    else:
        print("No disagreements found.")

    # Compact summary only. No row-level review data is transmitted.
    summary = {
        "analysis": "CyberSense blinded review agreement",
        "total_cases_in_A": len(a),
        "total_cases_in_B": len(b),
        "matching_case_ids": len(matched),
        "complete_double_reviews": len(complete),
        "incomplete_double_reviews": len(incomplete),
        "exact_agreement": exact_agreement,
        "linear_weighted_kappa": (
            float(linear_kappa)
            if np.isfinite(linear_kappa) else None
        ),
        "quadratic_weighted_kappa": (
            float(quadratic_kappa)
            if np.isfinite(quadratic_kappa) else None
        ),
        "disagreements": len(disagreements),
        "priority_order": PRIORITIES,
        "data_type": "synthetic security scenarios",
    }

    with open(SUMMARY_FILE, "w", encoding="utf-8") as file:
        json.dump(summary, file, indent=2)

    print("\nSummary saved locally:", SUMMARY_FILE)
    print("\nAnalysis completed.")
    print("No files were uploaded or transmitted.")


if __name__ == "__main__":
    main()