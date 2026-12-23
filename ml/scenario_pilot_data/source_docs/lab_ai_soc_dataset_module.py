"""
AI-Improved SOC lab module
Defensive educational module for generating synthetic SOC alerts, enriching them
with CTI and asset criticality, training an alert-prioritization model, and routing
alerts into SOC queues.

No real malware, exploit code, or live network activity is included.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Iterable, Tuple

import numpy as np
import pandas as pd


SEVERITIES = ["low", "medium", "high", "critical"]
ALERT_TYPES = [
    "failed_login_burst",
    "impossible_travel",
    "malware_detection",
    "suspicious_powershell",
    "dns_tunneling",
    "data_exfiltration",
    "port_scan",
    "privilege_escalation",
    "cloud_api_anomaly",
    "edr_policy_disabled",
]
USERS = ["alice", "bob", "carla", "dmytro", "elena", "fatima", "george", "hana", "ivan", "joel"]
ASSET_TYPES = ["workstation", "server", "domain_controller", "database", "cloud_resource"]
TACTICS = [
    "initial_access", "execution", "persistence", "privilege_escalation",
    "defense_evasion", "credential_access", "discovery", "lateral_movement",
    "command_and_control", "exfiltration",
]


@dataclass(frozen=True)
class SOCWeights:
    """Weights for P(a)=alpha*sML(a)+beta*cCTI(a)+gamma*h(a)."""

    alpha: float = 0.60
    beta: float = 0.25
    gamma: float = 0.15

    def validate(self) -> None:
        total = self.alpha + self.beta + self.gamma
        if not np.isclose(total, 1.0):
            raise ValueError(f"Weights must sum to 1.0, got {total:.4f}")
        if min(self.alpha, self.beta, self.gamma) < 0:
            raise ValueError("Weights must be non-negative")


def _rng(seed: int | None) -> np.random.Generator:
    return np.random.default_rng(seed)


def generate_assets(n_assets: int = 70, seed: int | None = 42) -> pd.DataFrame:
    """Create a synthetic asset inventory with normalized criticality h(a)."""
    rng = _rng(seed)
    rows = []
    for i in range(n_assets):
        asset_type = rng.choice(ASSET_TYPES, p=[0.48, 0.23, 0.07, 0.12, 0.10])
        base = {
            "workstation": 0.25,
            "server": 0.55,
            "domain_controller": 0.95,
            "database": 0.85,
            "cloud_resource": 0.70,
        }[asset_type]
        criticality = float(np.clip(rng.normal(base, 0.08), 0.05, 1.0))
        rows.append({
            "asset_id": f"asset-{i+1:03d}",
            "hostname": f"{asset_type.replace('_', '-')}-{i+1:03d}",
            "asset_type": asset_type,
            "business_unit": rng.choice(["finance", "research", "hr", "operations", "student_lab"]),
            "criticality": round(criticality, 3),
        })
    return pd.DataFrame(rows)


def generate_cti(n_indicators: int = 110, seed: int | None = 42) -> pd.DataFrame:
    """Create synthetic CTI indicators with relevance cCTI(a)."""
    rng = _rng(seed + 11 if seed is not None else None)
    rows = []
    for i in range(n_indicators):
        ioc_type = rng.choice(["ip", "domain", "hash"], p=[0.45, 0.35, 0.20])
        if ioc_type == "ip":
            value = f"203.0.113.{rng.integers(1, 255)}"
        elif ioc_type == "domain":
            value = f"bad-{rng.integers(1000, 9999)}.example"
        else:
            value = "sha256:" + "".join(rng.choice(list("abcdef0123456789"), size=32))
        rows.append({
            "ioc_id": f"ioc-{i+1:04d}",
            "ioc_type": ioc_type,
            "ioc_value": value,
            "tactic": rng.choice(TACTICS),
            "relevance": round(float(rng.beta(5, 2)), 3),
            "confidence": round(float(rng.beta(6, 2)), 3),
            "source": rng.choice(["approved_cti_feed", "internal_case_notes", "sector_isac"]),
        })
    return pd.DataFrame(rows)


def generate_alerts(
    n_alerts: int = 1200,
    assets: pd.DataFrame | None = None,
    cti: pd.DataFrame | None = None,
    seed: int | None = 42,
) -> pd.DataFrame:
    """Create synthetic labeled alerts with enough signal for a classroom ML lab."""
    rng = _rng(seed + 22 if seed is not None else None)
    assets = generate_assets(seed=seed) if assets is None else assets.copy()
    cti = generate_cti(seed=seed) if cti is None else cti.copy()

    cti_values = cti["ioc_value"].to_numpy()
    asset_probs = assets["criticality"].to_numpy()
    asset_probs = asset_probs / asset_probs.sum()

    rows = []
    start = pd.Timestamp("2026-01-01 00:00:00")
    for i in range(n_alerts):
        asset_row = assets.iloc[int(rng.choice(len(assets), p=asset_probs))]
        alert_type = rng.choice(ALERT_TYPES)
        sev = rng.choice(SEVERITIES, p=[0.34, 0.36, 0.21, 0.09])
        sev_num = {"low": 0.15, "medium": 0.40, "high": 0.72, "critical": 0.92}[sev]
        hour = int(rng.integers(0, 24))
        off_hours = int(hour < 7 or hour > 19)
        auth_failures = int(rng.poisson(3))
        if alert_type in ["failed_login_burst", "privilege_escalation"]:
            auth_failures += int(rng.poisson(9))
        process_anomaly = float(np.clip(rng.normal(0.25, 0.20), 0, 1))
        network_volume_mb = float(max(0, rng.lognormal(3.5, 1.0)))
        if alert_type in ["data_exfiltration", "dns_tunneling"]:
            network_volume_mb *= rng.uniform(2.0, 6.0)
            process_anomaly = max(process_anomaly, float(rng.uniform(0.55, 0.95)))

        has_ioc = rng.random() < (0.08 + 0.18 * sev_num + 0.20 * process_anomaly)
        matched_ioc = str(rng.choice(cti_values)) if has_ioc else ""
        cti_relevance = float(cti.loc[cti["ioc_value"] == matched_ioc, "relevance"].iloc[0]) if has_ioc else 0.0

        risk_logit = (
            -3.0
            + 2.2 * sev_num
            + 1.8 * cti_relevance
            + 1.6 * float(asset_row["criticality"])
            + 1.1 * process_anomaly
            + 0.35 * off_hours
            + 0.045 * min(auth_failures, 35)
            + 0.006 * min(network_volume_mb, 700)
        )
        true_prob = 1 / (1 + np.exp(-risk_logit))
        is_true_positive = int(rng.random() < true_prob)
        rows.append({
            "alert_id": f"alert-{i+1:05d}",
            "timestamp": start + pd.Timedelta(minutes=int(i * rng.integers(3, 18))),
            "source": rng.choice(["SIEM", "EDR", "IDS", "Identity", "Cloud"]),
            "alert_type": alert_type,
            "severity": sev,
            "user": rng.choice(USERS),
            "asset_id": asset_row["asset_id"],
            "source_ip": f"10.{rng.integers(0, 10)}.{rng.integers(0, 255)}.{rng.integers(1, 255)}",
            "destination_ip": f"192.0.2.{rng.integers(1, 255)}",
            "off_hours": off_hours,
            "auth_failures": auth_failures,
            "process_anomaly_score": round(process_anomaly, 3),
            "network_volume_mb": round(network_volume_mb, 2),
            "matched_ioc": matched_ioc,
            "cti_relevance": round(cti_relevance, 3),
            "true_positive": is_true_positive,
        })
    return pd.DataFrame(rows)


def generate_analyst_feedback(alerts: pd.DataFrame, seed: int | None = 42, sample_size: int = 220) -> pd.DataFrame:
    """Create synthetic analyst decisions for the human-in-the-loop exercise."""
    rng = _rng(seed + 33 if seed is not None else None)
    sample_size = min(sample_size, len(alerts))
    sample = alerts.sample(sample_size, random_state=seed).copy()
    decisions = []
    for _, row in sample.iterrows():
        correct = rng.random() > 0.08
        label = int(row["true_positive"]) if correct else 1 - int(row["true_positive"])
        decisions.append({
            "alert_id": row["alert_id"],
            "analyst_label": label,
            "analyst_decision": "escalate" if label else "close_false_positive",
            "comment": "Synthetic feedback for retraining and playbook tuning",
        })
    return pd.DataFrame(decisions)


def write_datasets(output_dir: str | Path = "datasets", seed: int | None = 42, n_alerts: int = 1200) -> Dict[str, Path]:
    """Generate and save assets, CTI, alerts, and feedback CSV files."""
    output = Path(output_dir)
    output.mkdir(parents=True, exist_ok=True)
    assets = generate_assets(seed=seed)
    cti = generate_cti(seed=seed)
    alerts = generate_alerts(n_alerts=n_alerts, assets=assets, cti=cti, seed=seed)
    feedback = generate_analyst_feedback(alerts, seed=seed)
    paths = {
        "assets": output / "assets.csv",
        "cti": output / "cti_indicators.csv",
        "alerts": output / "soc_alerts.csv",
        "feedback": output / "analyst_feedback.csv",
    }
    assets.to_csv(paths["assets"], index=False)
    cti.to_csv(paths["cti"], index=False)
    alerts.to_csv(paths["alerts"], index=False)
    feedback.to_csv(paths["feedback"], index=False)
    return paths


def enrich_alerts(alerts: pd.DataFrame, assets: pd.DataFrame) -> pd.DataFrame:
    """Join alerts to asset context."""
    enriched = alerts.merge(
        assets[["asset_id", "hostname", "asset_type", "business_unit", "criticality"]],
        on="asset_id",
        how="left",
    )
    enriched["criticality"] = enriched["criticality"].fillna(0.25)
    return enriched


def build_features(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """Return feature matrix X and label y."""
    y = df["true_positive"].astype(int)
    feature_cols = [
        "source", "alert_type", "severity", "off_hours", "auth_failures",
        "process_anomaly_score", "network_volume_mb", "cti_relevance",
        "asset_type", "criticality",
    ]
    X = df[feature_cols].copy()
    return X, y


def train_prioritization_model(df: pd.DataFrame, random_state: int = 42):
    """Train a classroom-friendly gradient boosting model and return metrics."""
    from sklearn.compose import ColumnTransformer
    from sklearn.ensemble import GradientBoostingClassifier
    from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
    from sklearn.model_selection import train_test_split
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    X, y = build_features(df)
    categorical = ["source", "alert_type", "severity", "asset_type"]
    numeric = [col for col in X.columns if col not in categorical]
    preprocessor = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),
        ("num", StandardScaler(), numeric),
    ])
    model = Pipeline([
        ("preprocessor", preprocessor),
        ("classifier", GradientBoostingClassifier(random_state=random_state)),
    ])
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, stratify=y, random_state=random_state
    )
    model.fit(X_train, y_train)
    probs = model.predict_proba(X_test)[:, 1]
    preds = (probs >= 0.5).astype(int)
    metrics = {
        "accuracy": accuracy_score(y_test, preds),
        "precision": precision_score(y_test, preds),
        "recall": recall_score(y_test, preds),
        "f1": f1_score(y_test, preds),
        "roc_auc": roc_auc_score(y_test, probs),
        "test_size": int(len(y_test)),
    }
    return model, metrics, X_test, y_test, probs


def score_and_route(
    df: pd.DataFrame,
    ml_probability: Iterable[float],
    weights: SOCWeights = SOCWeights(),
    low_threshold: float = 0.35,
    high_threshold: float = 0.72,
) -> pd.DataFrame:
    """Apply P(a) and assign SOC queue/playbook recommendations."""
    weights.validate()
    scored = df.copy()
    scored["ml_probability"] = np.asarray(list(ml_probability), dtype=float)
    scored["priority_score"] = (
        weights.alpha * scored["ml_probability"]
        + weights.beta * scored["cti_relevance"].astype(float)
        + weights.gamma * scored["criticality"].astype(float)
    ).round(4)

    def route(score: float) -> str:
        if score < low_threshold:
            return "auto_close_or_low_priority_review"
        if score < high_threshold:
            return "analyst_review_with_llm_enrichment"
        return "high_priority_escalation_and_soar_candidate"

    def playbook(row) -> str:
        if row["priority_score"] < low_threshold:
            return "document_and_close_after_sampling"
        if row["alert_type"] in ["failed_login_burst", "impossible_travel", "privilege_escalation"]:
            return "identity_enrichment_and_password_reset_request"
        if row["alert_type"] in ["malware_detection", "suspicious_powershell", "edr_policy_disabled"]:
            return "endpoint_enrichment_and_isolation_approval"
        if row["alert_type"] in ["data_exfiltration", "dns_tunneling"]:
            return "network_containment_recommendation"
        return "ticket_creation_and_context_collection"

    scored["route"] = scored["priority_score"].apply(route)
    scored["recommended_playbook"] = scored.apply(playbook, axis=1)
    return scored


def build_llm_triage_note(row: pd.Series) -> str:
    """Create a grounded triage note template. This simulates a retrieval-grounded LLM output."""
    evidence = [
        f"Alert {row['alert_id']} from {row['source']} has type {row['alert_type']} and severity {row['severity']}.",
        f"Asset {row['hostname']} is a {row['asset_type']} with criticality {row['criticality']}.",
        f"CTI relevance is {row['cti_relevance']} and matched IOC is {row['matched_ioc'] or 'none'}.",
        f"Observed auth failures: {row['auth_failures']}; process anomaly score: {row['process_anomaly_score']}.",
    ]
    next_steps = [
        "Verify asset owner and recent change tickets.",
        "Compare related alerts for the same user, asset, and IOC.",
        f"Use playbook: {row.get('recommended_playbook', 'ticket_creation_and_context_collection')}.",
        "Require analyst approval before irreversible containment.",
    ]
    return "Evidence: " + " ".join(evidence) + " Next steps: " + " ".join(next_steps)


if __name__ == "__main__":
    paths = write_datasets()
    for name, path in paths.items():
        print(f"{name}: {path}")
