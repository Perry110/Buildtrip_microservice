"""Rerank catalog candidates — same contract as `ai_rerank_service` POST /api/v1/recommend."""

from __future__ import annotations

import json
import math
import uuid
from functools import lru_cache
from pathlib import Path

from app.core.config import settings
from app.infra.projection_places import ProjectionPlaceMeta, fetch_projection_places_by_ids
from app.ml_core.feature_engineering.preprocessor import haversine_km
from app.schemas.recommend import RankedPlace, RecommendRequest, RecommendResponse

_DEFAULT_W_BPR = 0.4
_DEFAULT_W_TAG = 0.3
_DEFAULT_W_DIST = 0.2
_DEFAULT_W_POP = 0.1


@lru_cache(maxsize=1)
def _load_rerank_weights() -> tuple[float, float, float, float]:
    """feat_bpr, feat_tag_sim, feat_dist, feat_pop — from models/rerank_weights.json if present."""
    path = Path(settings.rerank_weights_path)
    if not path.is_file():
        return _DEFAULT_W_BPR, _DEFAULT_W_TAG, _DEFAULT_W_DIST, _DEFAULT_W_POP
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        w = payload.get("weights") or {}
        return (
            float(w.get("feat_bpr", _DEFAULT_W_BPR)),
            float(w.get("feat_tag_sim", _DEFAULT_W_TAG)),
            float(w.get("feat_dist", _DEFAULT_W_DIST)),
            float(w.get("feat_pop", _DEFAULT_W_POP)),
        )
    except (OSError, json.JSONDecodeError, TypeError, ValueError):
        return _DEFAULT_W_BPR, _DEFAULT_W_TAG, _DEFAULT_W_DIST, _DEFAULT_W_POP
_DISTANCE_HALF_LIFE_KM = 50.0
_RATING_SCALE_MAX = 5.0
_REVIEW_COUNT_CAP = 500.0


def _reference_point(body: RecommendRequest) -> tuple[float, float]:
    if body.anchor_place is not None:
        return body.anchor_place.lat, body.anchor_place.lng
    return body.fallback_lat, body.fallback_lng


def _normalized_distance_score(distance_km: float) -> float:
    return float(math.exp(-distance_km / _DISTANCE_HALF_LIFE_KM))


def _feat_pop(average_rating: float, review_count: int) -> float:
    norm_rating = max(0.0, min(1.0, average_rating / _RATING_SCALE_MAX))
    norm_reviews = math.log1p(max(0, review_count)) / math.log1p(_REVIEW_COUNT_CAP)
    norm_reviews = max(0.0, min(1.0, norm_reviews))
    return 0.5 * norm_rating + 0.5 * norm_reviews


def _feat_tag_similarity(user_tags: dict[str, float], place_tags: dict[str, float]) -> float:
    if not user_tags:
        return 0.5
    keys = sorted(set(user_tags) | set(place_tags))
    if not keys:
        return 0.0
    u = [float(user_tags.get(k, 0.0)) for k in keys]
    v = [float(place_tags.get(k, 0.0)) for k in keys]
    dot = sum(a * b for a, b in zip(u, v))
    nu = math.sqrt(sum(a * a for a in u))
    nv = math.sqrt(sum(b * b for b in v))
    if nu == 0 or nv == 0:
        return 0.0
    cos = dot / (nu * nv)
    return max(0.0, min(1.0, (cos + 1.0) / 2.0))


def _feat_bpr(meta: ProjectionPlaceMeta) -> float:
    bpr = meta.tag_scores.get("bpr_score")
    if bpr is not None:
        return max(0.0, min(1.0, float(bpr)))
    if meta.average_rating > 0:
        return max(0.0, min(1.0, meta.average_rating / _RATING_SCALE_MAX))
    return 0.5


class CatalogRerankService:
    def recommend(self, body: RecommendRequest) -> RecommendResponse:
        trace_id = str(uuid.uuid4())
        ref_lat, ref_lng = _reference_point(body)
        max_km = body.max_distance_km
        places = fetch_projection_places_by_ids(body.candidate_place_ids)

        ranked: list[RankedPlace] = []
        for pid in body.candidate_place_ids:
            meta = places.get(pid)
            if meta is None:
                continue
            if meta.status and meta.status.upper() not in ("APPROVED", "PUBLISHED"):
                continue

            dist_km = haversine_km(ref_lat, ref_lng, meta.lat, meta.lng)
            if max_km is not None and dist_km > max_km:
                continue

            feat_dist = _normalized_distance_score(dist_km)
            feat_bpr = _feat_bpr(meta)
            feat_pop = _feat_pop(meta.average_rating, meta.review_count)
            feat_tag_sim = _feat_tag_similarity(body.user_tag_scores, meta.tag_scores)
            w_bpr, w_tag, w_dist, w_pop = _load_rerank_weights()
            final_score = (
                w_bpr * feat_bpr
                + w_tag * feat_tag_sim
                + w_dist * feat_dist
                + w_pop * feat_pop
            )
            ranked.append(
                RankedPlace(
                    place_id=pid,
                    final_score=final_score,
                    feat_bpr=feat_bpr,
                    feat_dist=feat_dist,
                    feat_tag_sim=feat_tag_sim,
                    feat_pop=feat_pop,
                    noise_delta=0.0,
                ),
            )

        ranked.sort(key=lambda row: row.final_score, reverse=True)
        return RecommendResponse(trace_id=trace_id, results=ranked[: body.limit])
