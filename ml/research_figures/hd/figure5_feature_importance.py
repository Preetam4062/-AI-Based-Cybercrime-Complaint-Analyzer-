
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt

# Project and output paths
BASE = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent

# Read actual CyberSense feature importance results
csv_file = BASE / "feature_importance_without_timing.csv"
df = pd.read_csv(csv_file)

# Select the 10 most important features
df = df.sort_values("Importance", ascending=False).head(10)
df = df.sort_values("Importance", ascending=True)

# Create graph
fig, ax = plt.subplots(figsize=(10, 6))

bars = ax.barh(
    df["Feature"],
    df["Importance"],
    height=0.65
)

ax.set_title(
    "Feature Importance After Excluding Timing Features",
    pad=16,
    fontweight="bold"
)
ax.set_xlabel("Feature Importance")
ax.set_ylabel("Features")

ax.grid(axis="x", linestyle="--", alpha=0.35)
ax.set_axisbelow(True)

ax.bar_label(bars, fmt="%.4f", padding=5, fontsize=9)
ax.margins(x=0.18)

plt.tight_layout()

# Save high-resolution files
fig.savefig(
    OUT / "Figure_5_Feature_Importance.png",
    dpi=300,
    bbox_inches="tight"
)

fig.savefig(
    OUT / "Figure_5_Feature_Importance.pdf",
    bbox_inches="tight"
)

plt.close(fig)

print("Figure 5 created successfully!")
print("PNG and PDF saved in:", OUT)
