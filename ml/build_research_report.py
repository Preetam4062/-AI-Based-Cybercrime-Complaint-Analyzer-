
"""
CyberSense Research Experiment Report Builder

Run from the existing ml folder:
    python build_research_report.py

Reads existing experiment outputs and writes:
    research_outputs/CYBERSENSE_RESEARCH_EXPERIMENT_LOG.md
    research_outputs/experiment_manifest.json

This script does not retrain models or modify existing datasets.
It does not upload or transmit files.
"""

import hashlib
import json
import platform
import sys

from datetime import datetime, timezone
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path


ROOT = Path.cwd()
DATA = ROOT / "scenario_pilot_data"
OUT = ROOT / "research_outputs"

PILOT_METRICS = DATA / "synthetic_pilot_metrics.json"
ABLATION_METRICS = DATA / "synthetic_pilot_ablation_metrics.json"

OUT.mkdir(parents=True, exist_ok=True)


def load_json(path):
    if not path.exists():
        raise FileNotFoundError(
            f"Required experiment output not found:\n{path}\n\n"
            "Run the corresponding experiment script first."
        )

    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def package_version(name):
    try:
        return version(name)
    except PackageNotFoundError:
        return "not installed"


def sha256_file(path):
    digest = hashlib.sha256()

    with path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(block)

    return digest.hexdigest()


def fmt(value, digits=4):
    if value is None:
        return "not available"

    if isinstance(value, (int, float)):
        return f"{value:.{digits}f}"

    return str(value)


def metric_table(metrics):
    lines = [
        "| Method | Average precision | ROC-AUC | Precision@top 25% | Recall@top 25% |",
        "|---|---:|---:|---:|---:|",
    ]

    for name, result in metrics.items():
        lines.append(
            f"| {name} "
            f"| {fmt(result.get('average_precision'))} "
            f"| {fmt(result.get('roc_auc'))} "
            f"| {fmt(result.get('precision_at_k'))} "
            f"| {fmt(result.get('recall_at_k'))} |"
        )

    return "\n".join(lines)


def record_file(path, hash_limit_bytes=50 * 1024 * 1024):
    """Record a file's size and hash small files without hashing huge datasets."""

    if not path.exists():
        optional_outputs = {
            DATA / "vulnerability_context.csv",
            DATA / "vulnerability_context_metadata.json",
        }
        return {
            "path": str(path.relative_to(ROOT)),
            "status": (
                "not_generated"
                if path in optional_outputs
                else "missing"
            ),
        }

    size = path.stat().st_size

    record = {
        "path": str(path.relative_to(ROOT)),
        "status": "present",
        "size_bytes": size,
    }

    if size == 0:
        record["status"] = "empty"
        record["sha256"] = hashlib.sha256(b"").hexdigest()
    elif size <= hash_limit_bytes:
        record["sha256"] = sha256_file(path)
    else:
        record["sha256"] = None
        record["hash_skipped_reason"] = (
            "File exceeds 50 MiB; hashing skipped to avoid "
            "unnecessary processing of large datasets."
        )

    return record


def main():
    created_at = datetime.now(timezone.utc).isoformat(
        timespec="seconds"
    )

    pilot = load_json(PILOT_METRICS)
    ablation = load_json(ABLATION_METRICS)
    single_review = load_json(DATA / "single_review_pilot_summary.json")
    review_ml = single_review["metrics"]["ml_only"]
    review_fusion = single_review["metrics"]["risk_fusion"]

    ml_metrics = pilot["ml_only"]
    fusion_metrics = pilot["risk_fusion"]
    methods = ablation["methods"]
    differences = ablation["differences_from_ml_only"]

    bootstrap = ablation.get(
        "bootstrap_full_fusion_vs_ml_only", {}
    )

    ap_bootstrap = bootstrap.get("average_precision", {})
    auc_bootstrap = bootstrap.get("roc_auc", {})

    # Include the source code, small result files and relevant datasets.
    # Large MU-IoT CSV files are inventoried but not hashed.
    files_to_record = [
        ROOT / "train_model.py",
        ROOT / "train_model_all.py",
        ROOT / "validate_model.py",
        ROOT / "validate_unseen_subset.py",
        ROOT / "risk_fusion_model.py",
        ROOT / "test_risk_fusion_model.py",
        ROOT / "collect_vulnerability_context.py",
        ROOT / "audit_scenario_pilot.py",
        ROOT / "run_synthetic_pilot.py",
        ROOT / "evaluate_fusion_ablation.py",
        ROOT / "prepare_reference_priority_review.py",
        ROOT / "analyze_review_agreement.py",
        ROOT / "evaluate_single_review_pilot.py",
        DATA / "single_review_pilot_summary.json",
        DATA / "single_review_pilot_results.csv",
        DATA / "single_review_spearman_comparison.png",
        DATA / "single_review_ndcg_comparison.png",
        ROOT / "plot_single_review_pilot.py",
        ROOT / "risk_fusion_cases.csv",
        ROOT / "cybersense_model.pkl",
        ROOT / "cybersense_model_all.pkl",
        ROOT / "dataset" / "Subset0.csv",
        ROOT / "dataset" / "Subset1.csv",
        ROOT / "dataset" / "Subset2.csv",
        ROOT / "dataset" / "Subset3.csv",
        DATA / "soc_alerts.csv",
        DATA / "assets.csv",
        DATA / "cti_indicators.csv",
        DATA / "analyst_feedback.csv",
        DATA / "vulnerability_context.csv",
        DATA / "vulnerability_context_metadata.json",
        DATA / "synthetic_pilot_rankings.csv",
        DATA / "synthetic_pilot_metrics.json",
        DATA / "synthetic_pilot_ablation.csv",
        DATA / "synthetic_pilot_ablation_metrics.json",
        DATA / "reference_priority_review_pack_single_50.csv",
        DATA / "review_pack_single_50_completed.csv",
    ]

    file_records = [record_file(path) for path in files_to_record]

    empty_review = DATA / "review_pack_single_50_completed.csv"
    review_status = (
        "A completed single-reviewer evaluation is not available."
        if not empty_review.exists() or empty_review.stat().st_size == 0
        else "A non-empty review file exists; verify its completed labels "
             "before running the single-reviewer evaluation."
    )

    report = f"""# CyberSense Research Experiment Log

**Generated:** {created_at}  
**Project:** CyberSense cybersecurity intelligence platform  
**Report type:** Experimental log and reproducibility record

## 1. Research objective

Investigate whether contextual security evidence can improve the
prioritization of security alerts compared with machine-learning
detection scores alone.

The proposed CyberSense Risk-Fusion Model combines a detection
probability with contextual signals such as threat-intelligence
relevance and asset criticality. Vulnerability severity is another
planned input, but it is not linked to the alerts in the current
synthetic SOC experiment.

## 2. Experiment inventory

### Experiment A — MU-IoT Random Forest baseline

The existing training scripts use the `label` column as the binary
target and exclude `label`, `category`, and `type` from the features.

Reported experiments achieved 1.0000 for accuracy, precision, recall,
and F1-score in the runs discussed during development.

The exact held-out-subset experiment used the first valid rows
from each CSV after removing rows containing missing or infinite values.
Rows were selected in file order, not randomly:

- Training: first 25,000 valid rows from each of Subsets 0, 1, and 2.
- Total training rows: 75,000.
- Test: first 50,000 valid rows from Subset 3.
- Training class counts: 73,741 normal and 1,259 attack records.
- Test class counts: 49,212 normal and 788 attack records.
- Exact training/test feature-vector matches found: 34.
- Test records remaining after excluding those matches: 49,966.
- Metrics on the full and remaining test sets were all reported as 1.0000.

A separate saved-model validation tested 50,000 later records from
Subset 1: 49,181 normal and 819 attack records. It also reported
zero classification errors.

These unusually high metrics warrant additional investigation.
Removing exact duplicate vectors does not rule out other leakage,
dataset-specific shortcuts, related samples, or distribution
dependencies. They do not demonstrate perfect real-world performance.

### Experiment B — Risk-Fusion prototype

The weighted scoring prototype uses these provisional weights:

| Component | Weight |
|---|---:|
| ML attack probability | 0.40 |
| Vulnerability severity | 0.25 |
| Threat-intelligence evidence | 0.20 |
| Asset criticality | 0.15 |

These weights and the risk thresholds are design assumptions.
They have not been shown to be optimal or novel.

The prototype passed 11 unit tests covering weight validation,
score range, monotonic input behavior, missing context, and invalid inputs.

### Experiment C — Synthetic SOC pilot

The four synthetic data files contain:

- 1,200 security alerts.
- 70 asset records.
- 110 CTI rows, including duplicate IOC values.
- 220 synthetic analyst-feedback records.

The pilot trained a separate Random Forest on 980 alerts and held out
the 220 feedback-associated alerts from model training.

**ML-only results**

- Average precision: {ml_metrics.get('average_precision', float('nan')):.4f}
- ROC-AUC: {ml_metrics.get('roc_auc', float('nan')):.4f}
- Precision at top 25%: {ml_metrics.get('precision_at_k', float('nan')):.4f}
- Recall at top 25%: {ml_metrics.get('recall_at_k', float('nan')):.4f}

**Provisional risk-fusion results**

- Average precision: {fusion_metrics.get('average_precision', float('nan')):.4f}
- ROC-AUC: {fusion_metrics.get('roc_auc', float('nan')):.4f}
- Precision at top 25%: {fusion_metrics.get('precision_at_k', float('nan')):.4f}
- Recall at top 25%: {fusion_metrics.get('recall_at_k', float('nan')):.4f}

**Ablation comparison**

{metric_table(methods)}

The full fusion ranking placed 47 positive-feedback cases in the top 55,
compared with 41 for ML-only.

The exploratory paired bootstrap interval for the change in
average precision was **{fmt(ap_bootstrap.get('ci_95_low'), 4)} to
{fmt(ap_bootstrap.get('ci_95_high'), 4)}**. The interval includes zero.
The corresponding ROC-AUC difference interval was
**{fmt(auc_bootstrap.get('ci_95_low'), 4)} to
{fmt(auc_bootstrap.get('ci_95_high'), 4)}**, also including zero.

These intervals describe resampling variability within this synthetic
pilot; they are not evidence of real-world improvement.

## 3. Data-generation and evaluation limitations

The source generator constructs `true_positive` probabilistically from
severity, CTI relevance, asset criticality, process anomaly, off-hours
activity, authentication failures, and network volume. Those contextual
factors are consequently related to the synthetic target by design.

The feedback file is also synthetic. The generator flips some of the
original synthetic labels and maps each resulting label directly to
`escalate` or `close_false_positive`. Those decisions are therefore
not independent operational ground truth.

The current synthetic alert dataset does not provide verified CVE/CVSS
associations for individual alerts. The public vulnerability catalogue
collected separately is reference metadata, not a set of linked alert
cases.

The 50-case AI-assisted, single-reviewer pilot has completed. Its
results are reported in Experiment D above; it is not independent
multi-reviewer validation.

### Experiment D - AI-assisted 50-case review pilot

This synthetic pilot used priority assignments from one reviewer who had
access to AI-generated draft suggestions. These assignments are not
independent ground truth.

| Metric | ML-only | Risk-Fusion |
|---|---:|---:|
| Spearman priority correlation | {fmt(review_ml.get("spearman_priority_correlation"))} | {fmt(review_fusion.get("spearman_priority_correlation"))} |
| NDCG@13 | {fmt(review_ml.get("ndcg_at_k"))} | {fmt(review_fusion.get("ndcg_at_k"))} |
| Precision for urgent cases in top 13 | {fmt(review_ml.get("precision_at_k_for_P1_or_P2"))} | {fmt(review_fusion.get("precision_at_k_for_P1_or_P2"))} |
| Recall for urgent cases in top 13 | {fmt(review_ml.get("recall_at_k_for_P1_or_P2"))} | {fmt(review_fusion.get("recall_at_k_for_P1_or_P2"))} |

Risk-Fusion improved Spearman correlation but slightly reduced NDCG@13.
Both methods found 8 of 17 urgent cases in the top 13. Thus, this pilot
did not demonstrate improved urgent-case detection. The scenarios were
synthetic, only one AI-assisted reviewer participated, and verified
CVE/CVSS links were unavailable. These findings do not establish
real-world SOC effectiveness.

Graphs: `scenario_pilot_data/single_review_spearman_comparison.png`
and `scenario_pilot_data/single_review_ndcg_comparison.png`.

## 4. Reproducibility

This report is generated from the saved pilot metric JSON files and
the source/output file inventory. It does not retrain models.

See `experiment_manifest.json` for:

- report generation timestamp;
- Python and package versions;
- file existence and byte sizes;
- SHA-256 hashes of files up to 50 MiB;
- missing or empty artifacts.

Large dataset files are inventoried but not hashed by this script.
For strict reproduction of MU-IoT results, the exact source datasets,
model files, scripts, random seeds, library versions, and full terminal
logs should be preserved together.

## 5. Recommended next research steps

1. Preserve the current results and stop tuning weights against the
   synthetic feedback labels.
2. Complete a defensible reference-priority review or obtain another
   independently labelled dataset.
3. Record the origin of every reference label and avoid using labels
   produced by the same scoring formula being evaluated.
4. Evaluate alert-ranking metrics on held-out, independently assessed
   cases. Report uncertainty, the sample size, and reviewer agreement.
5. Test on appropriately independent data before making claims about
   generalization to real SOC environments.
6. Compare the proposed approach with straightforward baselines and
   document a reproducible ablation protocol.

## 6. Appropriate interpretation

The current results demonstrate that the Risk-Fusion code runs and
can change alert rankings on the synthetic dataset. They do **not**
establish that the method improves real-world incident prioritization
or that its algorithm is novel.

The research contribution must be established through further
comparison with existing methods and defensible independent evaluation.
"""

    report_path = OUT / "CYBERSENSE_RESEARCH_EXPERIMENT_LOG.md"
    report_path.write_text(report, encoding="utf-8")

    manifest = {
        "project": "CyberSense",
        "generated_at_utc": created_at,
        "working_directory": str(ROOT),
        "python_version": sys.version,
        "platform": platform.platform(),
        "packages": {
            "numpy": package_version("numpy"),
            "pandas": package_version("pandas"),
            "scikit-learn": package_version("scikit-learn"),
            "joblib": package_version("joblib"),
        },
        "primary_inputs": [
            str(PILOT_METRICS.relative_to(ROOT)),
            str(ABLATION_METRICS.relative_to(ROOT)),
            str((DATA / "single_review_pilot_summary.json").relative_to(ROOT)),
        ],
        "files": file_records,
        "limitations": [
            "MU-IoT perfect-score results require further leakage-resistant validation.",
            "Synthetic labels depend on contextual features used by risk fusion.",
            "Synthetic analyst feedback is not independent operational ground truth.",
            "CVSS is not linked to the current alert cases.",
            "The 50-case pilot used one reviewer who saw AI-generated draft priorities; it is not independent validation.",
        ],
    }

    manifest_path = OUT / "experiment_manifest.json"

    with manifest_path.open("w", encoding="utf-8") as file:
        json.dump(manifest, file, indent=2)

    print("=" * 70)
    print("CYBERSENSE RESEARCH REPORT GENERATED")
    print("=" * 70)
    print("\nReport:")
    print(report_path)
    print("\nReproducibility manifest:")
    print(manifest_path)
    print("\nIncluded existing synthetic pilot metrics:")
    print("  ML-only average precision:", fmt(ml_metrics.get("average_precision")))
    print("  Risk-fusion average precision:", fmt(fusion_metrics.get("average_precision")))
    print("\nNo models were retrained and no files were uploaded.")
    print("Review the report before using it in your research paper.")


if __name__ == "__main__":
    main()