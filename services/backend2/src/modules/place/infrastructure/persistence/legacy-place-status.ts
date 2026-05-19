import { PlaceStatus } from '../../domain/value-objects/place-status.vo.js';

const LEGACY_PUBLISHED = 'APPROVED';
const LEGACY_PENDING = new Set(['DRAFT', 'PENDING_REVIEW']);
const LEGACY_REJECTED = 'REJECTED';

export function legacyStatusFromDomain(status: PlaceStatus): string {
  switch (status) {
    case PlaceStatus.PUBLISHED:
      return LEGACY_PUBLISHED;
    case PlaceStatus.REJECTED:
      return LEGACY_REJECTED;
    case PlaceStatus.PENDING:
    default:
      return 'DRAFT';
  }
}

export function domainStatusFromLegacy(status: string): PlaceStatus {
  const normalized = status.trim().toUpperCase();
  if (normalized === LEGACY_PUBLISHED || normalized === 'PUBLISHED') {
    return PlaceStatus.PUBLISHED;
  }
  if (normalized === LEGACY_REJECTED) {
    return PlaceStatus.REJECTED;
  }
  if (LEGACY_PENDING.has(normalized) || normalized === 'PENDING') {
    return PlaceStatus.PENDING;
  }
  const lowered = status.trim().toLowerCase();
  if (Object.values(PlaceStatus).includes(lowered as PlaceStatus)) {
    return lowered as PlaceStatus;
  }
  return PlaceStatus.PENDING;
}

export function legacyStatusFromAdminFilter(status: string): string | undefined {
  switch (status.trim().toLowerCase()) {
    case 'pending':
      return 'DRAFT';
    case 'published':
      return LEGACY_PUBLISHED;
    case 'rejected':
      return LEGACY_REJECTED;
    case 'deleted':
      return 'deleted';
    default:
      return status;
  }
}

export const catalogVisibleLegacyStatus = LEGACY_PUBLISHED;

/** Status values accepted when resolving places for catalog, route overview, reviews. */
export const legacyVisiblePlaceStatuses = [
  LEGACY_PUBLISHED,
  'PUBLISHED',
  PlaceStatus.PUBLISHED,
] as const;
