import type { TrackingEventSource } from './tracking-action-type';

export interface PlaceImpressionPayload {
  place_id: string;
  position_rank: number;
  anchor_place_id?: string | null;
  itinerary_step: number;
  feat_bpr: number;
  feat_dist: number;
  feat_tag_sim: number;
  feat_pop: number;
}

export interface LogImpressionsJobPayload {
  trace_id: string;
  user_id: string;
  event_source?: TrackingEventSource;
  places: PlaceImpressionPayload[];
}

export interface LogActionJobPayload {
  trace_id: string;
  user_id: string;
  place_id: string;
  action_type: number;
  event_source?: TrackingEventSource;
  dwell_ms?: number;
  rating_value?: number;
  anchor_place_id?: string | null;
  itinerary_step?: number;
  feat_bpr?: number;
  feat_dist?: number;
  feat_tag_sim?: number;
  feat_pop?: number;
}
