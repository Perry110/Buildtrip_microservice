"""
Train linear rerank weights (feat_bpr, feat_tag_sim, feat_dist, feat_pop) from behavior logs.

Reads data/rerank_train_dataset.csv (from export_recommendation_logs.py).
Writes models/rerank_weights.json consumed by CatalogRerankService.

Run from ml-model-service/:
  python scripts/train_rerank_weights.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

from app.core.config import settings

SERVICE_ROOT = Path(__file__).resolve().parents[2]
FEATURES = ["feat_bpr", "feat_tag_sim", "feat_dist", "feat_pop"]
DEFAULT_WEIGHTS = {
    "feat_bpr": 0.4,
    "feat_tag_sim": 0.3,
    "feat_dist": 0.2,
    "feat_pop": 0.1,
}


def _sigmoid(x: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(x, -30.0, 30.0)))


def train_bpr_weights(
    df: pd.DataFrame,
    *,
    n_epochs: int = 60,
    lr: float = 0.08,
    l2: float = 0.01,
    n_pairs: int = 200,
    seed: int = 42,
) -> dict[str, float]:
    """BPR-SGD on trace_id groups; returns non-negative weights summing to 1."""
    rng = np.random.default_rng(seed)
    w = np.array([DEFAULT_WEIGHTS[f] for f in FEATURES], dtype=np.float64)

    X_all = df[FEATURES].to_numpy(dtype=np.float64)
    y_all = df["label"].to_numpy(dtype=np.float64)
    groups = df["trace_id"].astype(str).to_numpy()

    unique_traces = np.unique(groups)
    for _epoch in range(n_epochs):
        rng.shuffle(unique_traces)
        for trace_id in unique_traces:
            mask = groups == trace_id
            X_g = X_all[mask]
            y_g = y_all[mask]
            n = len(y_g)
            if n < 2:
                continue
            pi = rng.integers(0, n, size=n_pairs)
            pj = rng.integers(0, n, size=n_pairs)
            valid = y_g[pi] > y_g[pj]
            pi, pj = pi[valid], pj[valid]
            if len(pi) == 0:
                continue
            diff = X_g[pi] - X_g[pj]
            s_diff = diff @ w
            sigma = _sigmoid(s_diff)
            grad = -(1.0 - sigma)[:, None] * diff
            w -= lr * (grad.mean(axis=0) + l2 * w)
            w = np.maximum(w, 1e-6)

    w = np.maximum(w, 1e-6)
    w = w / w.sum()
    return {feat: float(w[i]) for i, feat in enumerate(FEATURES)}


def main(dataset_path: Path | None = None, output_path: Path | None = None) -> int:
    dataset_path = dataset_path or (SERVICE_ROOT / "data" / "rerank_train_dataset.csv")
    output_path = output_path or Path(settings.rerank_weights_path)
    if not dataset_path.is_file():
        print(f"Dataset not found: {dataset_path}")
        print("Run: python scripts/export_behavior_logs.py")
        return 1

    df = pd.read_csv(dataset_path)
    if len(df) < 10:
        print(f"Too few rows ({len(df)}). Collect more tracking before training.")
        return 1

    if df["trace_id"].nunique() < 2:
        print("Need at least 2 distinct trace_id groups for pairwise ranking.")
        return 1

    print(f"Training on {len(df)} rows, {df['trace_id'].nunique()} traces...")
    weights = train_bpr_weights(df)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "model_version": "rerank-bpr-v1",
        "weights": weights,
        "feature_order": FEATURES,
        "trained_rows": len(df),
    }
    output_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Saved -> {output_path}")
    for k, v in weights.items():
        print(f"  {k}: {v:.4f}")
    return 0
