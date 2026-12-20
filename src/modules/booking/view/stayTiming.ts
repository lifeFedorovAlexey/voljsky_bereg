import { localDay, shift } from './availability'

// Owner-approved timing for both houses. Does not assert availability or service mapping.
type Timing = Readonly<{
  zone: 'Europe/Moscow'
  offset: '+03:00'
  checkIn: `${number}:${number}`
  checkOut: `${number}:${number}`
}>
export const stayTiming = Object.freeze({
  zone: 'Europe/Moscow',
  offset: '+03:00',
  checkIn: '12:00',
  checkOut: '12:00',
} as const satisfies Timing)
export function stayDateTime(day: string, edge: 'checkIn' | 'checkOut') {
  return day + 'T' + stayTiming[edge] + ':00' + stayTiming.offset
}
export function stayPreferences(now: number) {
  const today = localDay(now)
  return {
    checkIn: stayTiming.checkIn,
    checkOut: stayTiming.checkOut,
    zone: stayTiming.zone,
    earliestArrival: now < Date.parse(stayDateTime(today, 'checkIn')) ? today : shift(today, 1),
  }
}
