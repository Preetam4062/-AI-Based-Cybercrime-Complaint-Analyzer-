
import pandas as pd
import matplotlib.pyplot as plt
import numpy as np

results = pd.read_csv("threshold_test_results.csv")
selected = results.loc[
    np.isclose(results["Threshold"], 0.60)
].iloc[0]

# Graph 1: Threshold versus evaluation metrics
plt.figure(figsize=(8, 5))

for metric in ["Precision", "Recall", "F1"]:
    plt.plot(
        results["Threshold"],
        results[metric],
        marker="o",
        label=metric
    )

plt.axvline(
    0.60,
    linestyle="--",
    label="Validation-selected threshold (0.60)"
)
plt.xlabel("Classification Threshold")
plt.ylabel("Score")
plt.title("Threshold Analysis — Non-Timing Features")
plt.xticks(results["Threshold"])
plt.ylim(0, 1)
plt.grid(True, alpha=0.3)
plt.legend()
plt.tight_layout()
plt.savefig("threshold_metrics.png", dpi=300)
plt.show()

# Graph 2: Confusion matrix at the selected threshold
matrix = np.array([
    [int(selected["TN"]), int(selected["FP"])],
    [int(selected["FN"]), int(selected["TP"])]
])

plt.figure(figsize=(6, 5))
plt.imshow(matrix, interpolation="nearest")
plt.colorbar(label="Number of records")

plt.xticks([0, 1], ["Predicted Normal", "Predicted Attack"])
plt.yticks([0, 1], ["Actual Normal", "Actual Attack"])

for i in range(2):
    for j in range(2):
        plt.text(
            j, i, f"{matrix[i, j]:,}",
            ha="center", va="center", fontsize=12
        )

plt.title("Confusion Matrix — Threshold 0.60")
plt.tight_layout()
plt.savefig("threshold_confusion_matrix.png", dpi=300)
plt.show()

print("Saved threshold_metrics.png")
print("Saved threshold_confusion_matrix.png")