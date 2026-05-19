/**
 * Trip planner stores calendar dates (`trip_day.date` YYYY-MM-DD) plus HH:mm slots.
 * Canonical UTC instants use the same numeric clock components interpreted as UTC
 * (no DST shifts — stable for itinerary APIs / calendar projections).
 */
export function utcInstantFromTripDayDateAndHhmm(dayDate: string, hhmm: string): Date {
  const [ys, ms, ds] = dayDate.split('-')
  const year = Number(ys)
  const month = Number(ms)
  const day = Number(ds)
  const timePart = hhmm.slice(0, 5)
  const [hs, mins] = timePart.split(':')
  const hour = Number(hs)
  const minute = Number(mins)
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0))
}
