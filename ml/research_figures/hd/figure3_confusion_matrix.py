
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt

# Output folder
OUT = Path(__file__).resolve().parent

# Actual confusion matrix values from CyberSense
cm = np.array([
    [194931, 1823],
    [317, 2929]
])

fig, ax = plt.subplots(figsize=(8, 6))

image = ax.imshow(cm, cmap="Blues")

# Labels
ax.set_title("Confusion Matrix – Random Forest Model", pad=16)
ax.set_xlabel("Predicted Label")
ax.set_ylabel("Actual Label")

ax.set_xticks([0, 1])
ax.set_xticklabels(["Normal", "Attack"])

ax.set_yticks([0, 1])
ax.set_yticklabels(["Normal", "Attack"])

# Display values
for i in range(2):
    for j in range(2):
        color = "white" if cm[i, j] > cm.max() * 0.5 else "black"
        ax.text(
            j, i, f"{cm[i, j]:,}",
            ha="center",
            va="center",
            fontsize=14,
            fontweight="bold",
            color=color
        )

fig.colorbar(image, ax=ax, label="Number of Records")

plt.tight_layout()

# Save HD PNG and PDF
fig.savefig(
    OUT / "Figure_3_Confusion_Matrix.png",
    dpi=300,
    bbox_inches="tight"
)

fig.savefig(
    OUT / "Figure_3_Confusion_Matrix.pdf",
    bbox_inches="tight"
)

plt.close(fig)

print("Figure 3 created successfully!")
print("PNG and PDF saved in:", OUT)
