import json
from pathlib import Path
import matplotlib.pyplot as plt

folder = Path("scenario_pilot_data")
with (folder / "single_review_pilot_summary.json").open(
    "r", encoding="utf-8"
) as f:
    results = json.load(f)

metrics = results["metrics"]
methods = ["ML-only", "Risk-Fusion"]
ml = metrics["ml_only"]
fusion = metrics["risk_fusion"]

charts = [
    (
        "spearman_priority_correlation",
        "Priority Ranking Correlation",
        "single_review_spearman_comparison.png",
    ),
    (
        "ndcg_at_k",
        "Ranking Quality (NDCG@13)",
        "single_review_ndcg_comparison.png",
    ),
]

for key, title, filename in charts:
    values = [ml[key], fusion[key]]
    fig, ax = plt.subplots(figsize=(7, 5))
    bars = ax.bar(methods, values)
    ax.set_title(title)
    ax.set_ylabel("Score")
    ax.set_ylim(0, 1)
    ax.bar_label(bars, fmt="%.4f", padding=4)
    ax.grid(axis="y", alpha=0.25)
    fig.tight_layout()
    fig.savefig(folder / filename, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print("Saved:", folder / filename)

print("Done. Both graphs use the saved pilot results.")
