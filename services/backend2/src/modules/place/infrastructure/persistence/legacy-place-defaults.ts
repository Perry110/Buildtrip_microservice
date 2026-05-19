/** Legacy `places.dataSource` values (platform enum). */
export const LEGACY_PLACE_DATA_SOURCE_CSV = 'CSV_SEED';
export const LEGACY_PLACE_DATA_SOURCE_PARTNER = 'PARTNER_CREATED';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}
