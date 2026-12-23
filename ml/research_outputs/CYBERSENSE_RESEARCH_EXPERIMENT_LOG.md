# CyberSense Research Experiment Log

**Generated:** 2026-10-13T12:18:24+00:00  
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

### Experiment A2 - Corrected held-out timing-feature ablation

A saved corrected evaluation compared all 103 input features with a
99-feature version that excludes LPT, SIT, FPT, and STT. The corrected
held-out test contained 50,000 records from Subset 3: 49,183 attack
records and 817 normal records.

| Evaluation | Accuracy | Attack precision | Attack recall | Attack F1 |
|---|---:|---:|---:|---:|
| All 103 features | 1.0000 | 1.0000 | 1.0000 | 1.0000 |
| Without four timing features | 0.98944 | 0.99899 | 0.99026 | 0.99461 |
| Without timing, unmatched vectors only | 0.98895 | 0.99731 | 0.99124 | 0.99426 |

With all features, the model made no errors on this test. Without timing
features, it produced 49 false positives and 479 missed attacks. The
unmatched-vector evaluation retained 13,939 records and also excluded
the four timing features.

The timing-only experiment was also reported to achieve perfect
classification. This indicates that the timing fields contain a strong
dataset-specific shortcut. The results do not establish that these
fields are the only source of leakage, nor do they establish real-world
attack-detection performance.

The corrected ablation should be reported separately from the earlier
saved-model Subset 1 evaluation of 50,000 records and the separate
200,000-row Subset 1 evaluation. Their sample sizes and evaluation
procedures differ, so their metrics must not be combined as if they
came from one test.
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

- Average precision: 0.7176
- ROC-AUC: 0.6498
- Precision at top 25%: 0.7455
- Recall at top 25%: 0.3203

**Provisional risk-fusion results**

- Average precision: 0.7630
- ROC-AUC: 0.6980
- Precision at top 25%: 0.8545
- Recall at top 25%: 0.3672

**Ablation comparison**

| Method | Average precision | ROC-AUC | Precision@top 25% | Recall@top 25% |
|---|---:|---:|---:|---:|
| A_ML_only | 0.7176 | 0.6498 | 0.7455 | 0.3203 |
| B_ML_plus_CTI | 0.7412 | 0.6748 | 0.8000 | 0.3438 |
| C_ML_plus_asset | 0.7485 | 0.6748 | 0.7818 | 0.3359 |
| D_full_fusion | 0.7630 | 0.6980 | 0.8545 | 0.3672 |

The full fusion ranking placed 47 positive-feedback cases in the top 55,
compared with 41 for ML-only.

The exploratory paired bootstrap interval for the change in
average precision was **-0.0042 to
0.0981**. The interval includes zero.
The corresponding ROC-AUC difference interval was
**-0.0033 to
0.1016**, also including zero.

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

The 50-case review file currently available is marked "Not yet
reviewed" for all 50 cases, and reviewer identity and review date are
blank. Therefore, independent human review of these cases is not
verified. The previously recorded Experiment D metrics are retained
as historical results, but their review provenance must be verified
before they are described as human-reviewed findings. This pilot is
not independent multi-reviewer validation.

### Experiment D - AI-assisted 50-case review pilot

This synthetic pilot used priority assignments from one reviewer who had
access to AI-generated draft suggestions. These assignments are not
independent ground truth.

| Metric | ML-only | Risk-Fusion |
|---|---:|---:|
| Spearman priority correlation | 0.5095 | 0.7404 |
| NDCG@13 | 0.8316 | 0.8184 |
| Precision for urgent cases in top 13 | 0.6154 | 0.6154 |
| Recall for urgent cases in top 13 | 0.4706 | 0.4706 |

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

