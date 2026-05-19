from fastapi import APIRouter, Depends

from app.api.dependencies import get_catalog_rerank_service
from app.schemas.recommend import RecommendRequest, RecommendResponse
from app.services.catalog_rerank_service import CatalogRerankService

router = APIRouter()


@router.post("/recommend", response_model=RecommendResponse)
def post_recommend(
    body: RecommendRequest,
    svc: CatalogRerankService = Depends(get_catalog_rerank_service),
) -> RecommendResponse:
    return svc.recommend(body)
