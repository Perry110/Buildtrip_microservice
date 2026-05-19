from pydantic import BaseModel, Field


class PlacePoint(BaseModel):
    place_id: str
    lat: float
    lng: float


class RecommendRequest(BaseModel):
    user_id: str
    anchor_place: PlacePoint | None = None
    fallback_lat: float
    fallback_lng: float
    candidate_place_ids: list[str]
    user_tag_scores: dict[str, float] = Field(default_factory=dict)
    max_distance_km: float | None = Field(default=None, ge=0.0)
    limit: int = Field(default=10, ge=1, le=1000)
    current_tags: list[str] | None = None


class RankedPlace(BaseModel):
    place_id: str
    final_score: float
    feat_bpr: float
    feat_dist: float
    feat_tag_sim: float
    feat_pop: float
    noise_delta: float = 0.0


class RecommendResponse(BaseModel):
    trace_id: str
    results: list[RankedPlace]
