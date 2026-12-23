from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = Path(__file__).resolve().parent

data = pd.read_csv(BASE_DIR.parent / "final_model_evaluation.csv")
result = data.iloc[0]

metrics = {
    "Accuracy": result["accuracy"] * 100,
    "Precision": result["precision"] * 100,
    "Recall": result["recall"] * 100,
    "F1-score": result["f1_score"] * 100,
}

fig, ax = plt.subplots(figsize=(8, 5.5))

bars = ax.bar(metrics.keys(), metrics.values(), width=0.58)

ax.set_title("Final Model Evaluation Metrics", fontsize=15, pad=15)
ax.set_ylabel("Score (%)")
ax.set_ylim(0, 110)
ax.set_yticks(range(0, 101, 20))
ax.grid(axis="y", linestyle="--", alpha=0.35)
ax.set_axisbelow(True)

for bar, value in zip(bars, metrics.values()):
    ax.text(
        bar.get_x() + bar.get_width() / 2,
        value + 2,
        f"{value:.2f}%",
        ha="center",
        fontsize=10
    )

fig.tight_layout()

png = OUTPUT_DIR / "Figure_4_Final_Model_Metrics.png"
pdf = OUTPUT_DIR / "Figure_4_Final_Model_Metrics.pdf"

fig.savefig(png, dpi=300, bbox_inches="tight")
fig.savefig(pdf, bbox_inches="tight")
plt.close(fig)

print("Figure 4 created successfully!")
print("PNG:", png)
print("PDF:", pdf)
