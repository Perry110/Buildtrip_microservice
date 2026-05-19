import { DESTINATION_IDS } from '../../../../modules/place/infrastructure/persistence/typeorm/destination.constants';

const HUBS: Array<{ id: string; lat: number; lng: number }> = [
  { id: DESTINATION_IDS.HO_CHI_MINH, lat: 10.762622, lng: 106.660172 },
  { id: DESTINATION_IDS.DA_LAT, lat: 11.9404192, lng: 108.4583136 },
  { id: DESTINATION_IDS.VUNG_TAU, lat: 10.346, lng: 107.084262 },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Pick nearest seeded destination hub by coordinates (for CSV seeding). */
export function nearestDestinationId(lat: number, lng: number): string {
  let bestId: string = DESTINATION_IDS.HO_CHI_MINH;
  let bestKm = Infinity;
  for (const h of HUBS) {
    const d = haversineKm(lat, lng, h.lat, h.lng);
    if (d < bestKm) {
      bestKm = d;
      bestId = h.id;
    }
  }
  return bestId;
}
