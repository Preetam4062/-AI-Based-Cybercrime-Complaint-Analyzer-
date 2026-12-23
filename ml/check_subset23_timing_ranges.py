import pandas as pd

FEATURES = ["LPT", "SIT", "FPT", "STT"]
TARGET = "label"
CHUNK_SIZE = 200_000

for subset in ["subset2.csv", "subset3.csv"]:
    path = f"dataset/{subset}"

    print(f"\n{'=' * 55}")
    print(f"Checking {subset}")
    print("=" * 55)

    stats = {
        label: {
            feature: {"min": float("inf"), "max": float("-inf")}
            for feature in FEATURES
        }
        for label in [0, 1]
    }

    counts = {0: 0, 1: 0}

    for chunk in pd.read_csv(
        path, usecols=[TARGET] + FEATURES,
        chunksize=CHUNK_SIZE
    ):
        for col in [TARGET] + FEATURES:
            chunk[col] = pd.to_numeric(
                chunk[col], errors="coerce"
            )

        chunk = chunk.dropna(subset=[TARGET] + FEATURES)

        for label in [0, 1]:
            group = chunk[chunk[TARGET] == label]
            counts[label] += len(group)

            if group.empty:
                continue

            for feature in FEATURES:
                stats[label][feature]["min"] = min(
                    stats[label][feature]["min"],
                    group[feature].min()
                )
                stats[label][feature]["max"] = max(
                    stats[label][feature]["max"],
                    group[feature].max()
                )

    print("Valid label counts:", counts)

    for feature in FEATURES:
        normal = stats[0][feature]
        attack = stats[1][feature]

        overlaps = (
            normal["min"] <= attack["max"]
            and attack["min"] <= normal["max"]
        )

        print(
            f"{feature}: "
            f"normal [{normal['min']:.10g}, "
            f"{normal['max']:.10g}], "
            f"attack [{attack['min']:.10g}, "
            f"{attack['max']:.10g}], "
            f"overlap={overlaps}"
        )