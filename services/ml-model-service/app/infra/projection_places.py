"""Load place metadata by id from ML Postgres projection (frontend /recommend)."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote_plus

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from app.core.config import settings

logger = logging.getLogger(__name__)

_FETCH_BY_IDS = text(
    """
    SELECT
      p.place_id::text AS place_id,
      p.lat::float8 AS lat,
      p.lng::float8 AS lng,
      COALESCE(p.average_rating::float8, 0.0) AS average_rating,
      p.review_count::int AS review_count,
      p.features AS features,
      p.status AS status
    FROM place_features_projection p
    WHERE p.place_id::text = ANY(:place_ids)
    """
)


@dataclass(frozen=True)
class ProjectionPlaceMeta:
    place_id: str
    lat: float
    lng: float
    average_rating: float
    review_count: int
    tag_scores: dict[str, float]
    status: str


def _engine() -> Engine | None:
    if not settings.ml_db_database:
        return None
    url = (
        f"postgresql+psycopg://{settings.ml_db_username}:"
        f"{quote_plus(settings.ml_db_password)}@{settings.ml_db_host}:"
        f"{settings.ml_db_port}/{settings.ml_db_database}"
    )
    return create_engine(url, pool_pre_ping=True, pool_timeout=5)


def _tag_scores_from_features(features: Any) -> dict[str, float]:
    if not isinstance(features, dict):
        return {}
    out: dict[str, float] = {}
    for key, value in features.items():
        if isinstance(key, str) and isinstance(value, (int, float)):
            out[key.strip().lower()] = float(value)
    return out


def fetch_projection_places_by_ids(place_ids: list[str]) -> dict[str, ProjectionPlaceMeta]:
    if not place_ids:
        return {}

    eng = _engine()
    if eng is None:
        return {}

    try:
        with eng.connect() as conn:
            rows = conn.execute(_FETCH_BY_IDS, {"place_ids": place_ids}).mappings().all()
    except Exception as exc:
        logger.warning("fetch_projection_places_by_ids failed: %s", exc)
        return {}

    out: dict[str, ProjectionPlaceMeta] = {}
    for row in rows:
        m = dict(row)
        pid = str(m["place_id"])
        features = m.get("features")
        out[pid] = ProjectionPlaceMeta(
            place_id=pid,
            lat=float(m["lat"]),
            lng=float(m["lng"]),
            average_rating=float(m["average_rating"] or 0.0),
            review_count=int(m["review_count"] or 0),
            tag_scores=_tag_scores_from_features(features),
            status=str(m.get("status") or ""),
        )
    return out
