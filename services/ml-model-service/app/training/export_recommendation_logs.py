"""
Export platform Postgres `recommendation_logs` → rerank training CSV.

Output columns match POST /api/v1/recommend features (CatalogRerankService):
  feat_bpr, feat_tag_sim, feat_dist, feat_pop + label 0–4.

Run from ml-model-service/:
  python scripts/export_behavior_logs.py
  python scripts/export_behavior_logs.py --since-days 90
"""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine, text

from app.core.config import settings
from app.training.behavior_labels import ACTION_NAMES, label_from_action

SERVICE_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = SERVICE_ROOT / "data"

# Same 4 features logged at rerank time and used in catalog_rerank_service.py
RERANK_FEATURE_COLUMNS = ["feat_bpr", "feat_tag_sim", "feat_dist", "feat_pop"]

LOGS_SQL = """
SELECT
  log_id,
  trace_id,
  user_id,
  place_id,
  position_rank,
  anchor_place_id,
  itinerary_step,
  feat_bpr,
  feat_dist,
  feat_tag_sim,
  feat_pop,
  action_type,
  event_source,
  dwell_ms,
  rating_value,
  created_at
FROM recommendation_logs
WHERE place_id IS NOT NULL AND TRIM(place_id) <> ''
{time_filter}
ORDER BY created_at
"""

def _postgres_driver() -> str:
    try:
        import psycopg  # noqa: F401

        return "postgresql+psycopg"
    except ImportError:
        return "postgresql+psycopg2"


def get_platform_database_url() -> str:
    driver = _postgres_driver()
    return (
        f"{driver}://{settings.platform_db_username}:{settings.platform_db_password}"
        f"@{settings.platform_db_host}:{settings.platform_db_port}/{settings.platform_db_database}"
    )


def fetch_logs(engine, since_days: int | None) -> pd.DataFrame:
    time_filter = ""
    if since_days is not None and since_days > 0:
        cutoff = datetime.now(timezone.utc) - timedelta(days=since_days)
        time_filter = f" AND created_at >= '{cutoff.isoformat()}'"
    sql = text(LOGS_SQL.format(time_filter=time_filter))
    with engine.connect() as conn:
        df = pd.read_sql(sql, conn)
    if df.empty:
        return df
    df["action_type"] = df["action_type"].astype(int)
    df["action_name"] = df["action_type"].map(ACTION_NAMES).fillna("unknown")
    df["row_label"] = df["action_type"].map(label_from_action)
    return df


def build_rerank_training_rows(
    logs: pd.DataFrame,
    *,
    min_trace_places: int,
) -> pd.DataFrame:
    if logs.empty:
        return pd.DataFrame(
            columns=["user_id", "trace_id", "place_id", *RERANK_FEATURE_COLUMNS, "label"],
        )

    agg = (
        logs.groupby(["user_id", "trace_id", "place_id"], as_index=False)
        .agg(
            label=("row_label", "max"),
            position_rank=("position_rank", "max"),
            event_source=("event_source", "first"),
            feat_bpr=("feat_bpr", "max"),
            feat_dist=("feat_dist", "max"),
            feat_tag_sim=("feat_tag_sim", "max"),
            feat_pop=("feat_pop", "max"),
            last_action_at=("created_at", "max"),
        )
    )

    trace_sizes = agg.groupby("trace_id")["place_id"].transform("count")
    agg = agg[trace_sizes >= min_trace_places].copy()

    for col in RERANK_FEATURE_COLUMNS:
        agg[col] = agg[col].fillna(0.5).clip(0.0, 1.0)

    agg["label"] = agg["label"].astype(int).clip(0, 4)
    return agg[
        [
            "user_id",
            "trace_id",
            "place_id",
            *RERANK_FEATURE_COLUMNS,
            "label",
            "position_rank",
            "event_source",
            "last_action_at",
        ]
    ]


def export_dataset(
    *,
    since_days: int | None,
    min_trace_places: int,
    output_raw: Path,
    output_train: Path,
) -> pd.DataFrame:
    url = get_platform_database_url()
    print(f"Platform DB: {settings.platform_db_host}:{settings.platform_db_port}/{settings.platform_db_database}")

    engine = create_engine(url)
    logs = fetch_logs(engine, since_days)
    print(f"  Raw log rows: {len(logs)}")

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    if logs.empty:
        print("  No rows in recommendation_logs — use the app and collect tracking first.")
        pd.DataFrame().to_csv(output_raw, index=False)
        pd.DataFrame(
            columns=["user_id", "trace_id", "place_id", *RERANK_FEATURE_COLUMNS, "label"],
        ).to_csv(output_train, index=False)
        return pd.DataFrame()

    train = build_rerank_training_rows(logs, min_trace_places=min_trace_places)
    logs.to_csv(output_raw, index=False)
    train.to_csv(output_train, index=False)

    print(f"  Traces: {train['trace_id'].nunique()}")
    print(f"  Training rows: {len(train)}")
    print(f"  Users: {train['user_id'].nunique()}")
    print("  Label distribution:")
    for grade, cnt in train["label"].value_counts().sort_index().items():
        pct = cnt / len(train) * 100 if len(train) else 0
        print(f"    grade {grade}: {cnt:>6}  ({pct:.1f}%)")
    print(f"  Saved raw   -> {output_raw}")
    print(f"  Saved train -> {output_train}")
    return train


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Export recommendation_logs (platform DB) for ml-model-service rerank training",
    )
    parser.add_argument("--since-days", type=int, default=None)
    parser.add_argument("--min-trace-places", type=int, default=2)
    parser.add_argument("--raw-out", type=Path, default=DATA_DIR / "behavior_logs_raw.csv")
    parser.add_argument("--train-out", type=Path, default=DATA_DIR / "rerank_train_dataset.csv")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    train = export_dataset(
        since_days=args.since_days,
        min_trace_places=args.min_trace_places,
        output_raw=args.raw_out,
        output_train=args.train_out,
    )
    return 0 if not train.empty else 1
