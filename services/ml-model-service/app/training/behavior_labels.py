"""Map recommendation_logs.action_type → relevance grade (0–4)."""

from __future__ import annotations

IMPRESSION = 0
VIEW_DETAIL = 1
ADD_TO_TRIP = 2
DWELL_CARD = 3
DWELL_DETAIL = 4
FAVOURITE = 5
REVIEW_HIGH = 6
REVIEW_LOW = 7
SKIP = -1
UNFAVOURITE = -2
REMOVE_FROM_TRIP = -3

ACTION_TO_LABEL: dict[int, int] = {
    IMPRESSION: 0,
    VIEW_DETAIL: 2,
    ADD_TO_TRIP: 4,
    DWELL_CARD: 1,
    DWELL_DETAIL: 3,
    FAVOURITE: 4,
    REVIEW_HIGH: 4,
    REVIEW_LOW: 0,
    SKIP: 0,
    UNFAVOURITE: 1,
    REMOVE_FROM_TRIP: 0,
}

ACTION_NAMES: dict[int, str] = {
    IMPRESSION: "impression",
    VIEW_DETAIL: "view_detail",
    ADD_TO_TRIP: "add_to_trip",
    DWELL_CARD: "dwell_card",
    DWELL_DETAIL: "dwell_detail",
    FAVOURITE: "favourite",
    REVIEW_HIGH: "review_high",
    REVIEW_LOW: "review_low",
    SKIP: "skip",
    UNFAVOURITE: "unfavourite",
    REMOVE_FROM_TRIP: "remove_from_trip",
}


def label_from_action(action_type: int) -> int:
    return ACTION_TO_LABEL.get(int(action_type), 0)
