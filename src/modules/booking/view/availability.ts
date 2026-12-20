export const variants = ['bath', 'tub', 'gazebo'] as const
export type Kind = (typeof variants)[number]
type Slot = { time: string; datetime: string; seance_length: number; sum_length?: number }
export type Availability = {
  date: string
  today: string
  dates: string[]
  times: string[]
  hours: number
  amount: number | null
  extra: number | null
  title?: string
  houseTerms?: string[]
  terms: string[]
}
export type Read = <T>(path: string) => Promise<T>
export const validId = (n: number) => Number.isSafeInteger(n) && n > 0
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date + 'T00:00:00Z') + 86400000 * n).toISOString().slice(0, 10)
export const localDay = (now: number) => new Date(now + 10800000).toISOString().slice(0, 10)
export function validDay(day: string, today: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    shift(day, 0) === day &&
    day >= today &&
    day <= shift(today, 180)
  )
}
export function starts(slots: Slot[], day: string, hours: number, now: number) {
  return [
    ...new Set(
      slots.flatMap((s) => {
        const time = s.time?.padStart(5, '0')
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
          s.datetime === day + 'T' + time + ':00+03:00' &&
          Date.parse(s.datetime) > now &&
          s.seance_length === hours * 3600 &&
          (s.sum_length === undefined || s.sum_length === s.seance_length)
          ? [time]
          : []
      }),
    ),
  ].sort()
}
export class InvalidChoice extends Error {}
