
from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt
import numpy as np

BASE = Path(__file__).resolve().parent
OUT = BASE / "research_figures"
OUT.mkdir(exist_ok=True)

# Read existing experiment results
groups = pd.read_csv(BASE / "feature_group_results_attack_corrected.csv")
importance = pd.read_csv(BASE / "feature_importance_without_timing.csv")

# -----------------------------
# Figure 1: Timing-feature ablation
# -----------------------------
order = [
    "All features",
    "Timing features only",
    "Without timing features",
]
groups = groups.set_index("Experiment").loc[order].reset_index()

metrics = {
    "Accuracy": "Accuracy",
    "Attack recall": "Attack_Recall",
    "Attack F1": "Attack_F1",
}

x = np.arange(len(groups))
width = 0.24

fig, ax = plt.subplots(figsize=(9, 5.5))

for i, (label, column) in enumerate(metrics.items()):
    ax.bar(
        x + (i - 1) * width,
        groups[column].astype(float) * 100,
        width,
        label=label,
    )

ax.set_ylabel("Score (%)")
ax.set_title("Effect of Removing Timing Features")
ax.set_xticks(x)
ax.set_xticklabels(
    ["All 103 features", "Timing only (4)", "Without timing (99)"]
)
ax.set_ylim(0, 105)
ax.legend()
ax.grid(axis="y", alpha=0.25)
fig.tight_layout()
fig.savefig(OUT / "figure1_timing_ablation.png", dpi=300)
plt.close(fig)

# -----------------------------
# Figure 2: Top 15 feature importances
# -----------------------------
top = importance.nlargest(15, "Importance").sort_values("Importance")

fig, ax = plt.subplots(figsize=(9, 6.5))
ax.barh(top["Feature"], top["Importance"])
ax.set_xlabel("Random Forest impurity importance")
ax.set_title("Top 15 Features After Removing Timing Features")
ax.grid(axis="x", alpha=0.25)
fig.tight_layout()
fig.savefig(OUT / "figure2_feature_importance.png", dpi=300)
plt.close(fig)

# -----------------------------
# Figure 3: Confusion matrix
# Without timing features, feature-group experiment
# -----------------------------
matrix = np.array([
    [48700, 492],
    [41, 767],
])

fig, ax = plt.subplots(figsize=(6.5, 5.5))
image = ax.imshow(matrix, cmap="Blues")

ax.set_xticks([0, 1])
ax.set_yticks([0, 1])
ax.set_xticklabels(["Predicted attack", "Predicted normal"])
ax.set_yticklabels(["Actual attack", "Actual normal"])
ax.set_title("Confusion Matrix: Without Timing Features")

threshold = matrix.max() / 2
for row in range(2):
    for col in range(2):
        ax.text(
            col,
            row,
            f"{matrix[row, col]:,}",
            ha="center",
            va="center",
            color="white" if matrix[row, col] > threshold else "black",
            fontsize=12,
        )

fig.colorbar(image, ax=ax, label="Number of records")
fig.tight_layout()
fig.savefig(OUT / "figure3_confusion_matrix.png", dpi=300)
plt.close(fig)

print("Research figures generated successfully:")
for path in sorted(OUT.glob("figure*.png")):
    print(f"{path.name} ({path.stat().st_size:,} bytes)")