/** Action codes stored in `recommendation_logs.action_type`. */
export const BehaviorActionType = {
  IMPRESSION: 0,
  VIEW_DETAIL: 1,
  ADD_TO_TRIP: 2,
  DWELL_CARD: 3,
  DWELL_DETAIL: 4,
  FAVOURITE: 5,
  REVIEW_HIGH: 6,
  REVIEW_LOW: 7,
  SKIP: -1,
  UNFAVOURITE: -2,
  REMOVE_FROM_TRIP: -3,
} as const;

export type BehaviorActionTypeCode =
  (typeof BehaviorActionType)[keyof typeof BehaviorActionType];

export const TRACKING_ACTION_TYPES = [
  BehaviorActionType.IMPRESSION,
  BehaviorActionType.VIEW_DETAIL,
  BehaviorActionType.ADD_TO_TRIP,
  BehaviorActionType.DWELL_CARD,
  BehaviorActionType.DWELL_DETAIL,
  BehaviorActionType.FAVOURITE,
  BehaviorActionType.REVIEW_HIGH,
  BehaviorActionType.REVIEW_LOW,
  BehaviorActionType.SKIP,
  BehaviorActionType.UNFAVOURITE,
  BehaviorActionType.REMOVE_FROM_TRIP,
] as const;

export type TrackingEventSource =
  | 'discover'
  | 'search'
  | 'detail_page'
  | 'trip_detail'
  | 'home'
  | 'favourite_list';

export const TRACKING_EVENT_SOURCES: TrackingEventSource[] = [
  'discover',
  'search',
  'detail_page',
  'trip_detail',
  'home',
  'favourite_list',
];

/** Redis tag-profile delta per action (null = no profile update). */
export function redisDeltaForAction(actionType: number): number | null {
  const map: Record<number, number> = {
    [BehaviorActionType.IMPRESSION]: 0,
    [BehaviorActionType.VIEW_DETAIL]: 1,
    [BehaviorActionType.ADD_TO_TRIP]: 5,
    [BehaviorActionType.DWELL_CARD]: 0.3,
    [BehaviorActionType.DWELL_DETAIL]: 1,
    [BehaviorActionType.FAVOURITE]: 3,
    [BehaviorActionType.REVIEW_HIGH]: 8,
    [BehaviorActionType.REVIEW_LOW]: -3,
    [BehaviorActionType.SKIP]: -1,
    [BehaviorActionType.UNFAVOURITE]: -2,
    [BehaviorActionType.REMOVE_FROM_TRIP]: -3,
  };
  return map[actionType] ?? null;
}

export function requiresPlaceId(actionType: number): boolean {
  return actionType !== BehaviorActionType.IMPRESSION;
}
