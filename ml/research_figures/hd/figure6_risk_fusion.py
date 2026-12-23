
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt

OUT = Path(__file__).resolve().parent

# Verified synthetic pilot results
metrics = ["Average Precision", "ROC-AUC"]

ml_only = [0.7176, 0.6498]
risk_fusion = [0.7630, 0.6980]

x = np.arange(len(metrics))
width = 0.34

fig, ax = plt.subplots(figsize=(9, 6))

bars1 = ax.bar(
    x - width / 2,
    ml_only,
    width,
    label="ML-only"
)

bars2 = ax.bar(
    x + width / 2,
    risk_fusion,
    width,
    label="Contextual Risk Fusion"
)

ax.set_title(
    "Performance Comparison: ML-only vs Contextual Risk Fusion",
    pad=16,
    fontweight="bold"
)

ax.set_ylabel("Performance Score")
ax.set_xticks(x)
ax.set_xticklabels(metrics)

ax.set_ylim(0, 0.9)
ax.legend(loc="upper left")

ax.grid(axis="y", linestyle="--", alpha=0.35)
ax.set_axisbelow(True)

ax.bar_label(bars1, fmt="%.4f", padding=4)
ax.bar_label(bars2, fmt="%.4f", padding=4)

plt.tight_layout()

# Export HD PNG and vector PDF
fig.savefig(
    OUT / "Figure_6_Risk_Fusion_Comparison.png",
    dpi=300,
    bbox_inches="tight"
)

fig.savefig(
    OUT / "Figure_6_Risk_Fusion_Comparison.pdf",
    bbox_inches="tight"
)

plt.close(fig)

print("Figure 6 created successfully!")
print("PNG and PDF saved in:", OUT)
