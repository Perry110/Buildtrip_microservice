from functools import lru_cache

from app.services.catalog_rerank_service import CatalogRerankService
from app.services.recommendation_service import ItineraryRecommendationService


@lru_cache
def get_recommendation_service() -> ItineraryRecommendationService:
    return ItineraryRecommendationService()


@lru_cache
def get_catalog_rerank_service() -> CatalogRerankService:
    return CatalogRerankService()
