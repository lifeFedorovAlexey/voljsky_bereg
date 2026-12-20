// @vitest-environment node
import { vi } from 'vitest'
import * as route from '../../src/app/(frontend)/booking-view-e4eba6a44e444aa0/data/route'
import { describe, it, expect } from 'vitest'
import { inspectDay, inspectLive } from '../../src/modules/booking/view/live'
import type { Read } from '../../src/modules/booking/view/availability'
const now = Date.parse('2026-12-20T09:00:00+03:00')
function sample(date: string, changed: Record<string, unknown> = {}) {
  const get = async (path: string) => {
    const result: Record<string, unknown> = {
      bookform: {
        company_id: 2134284,
        group_id: 0,
        phone_confirmation: false,
        sms_enabled: false,
        comment_required: false,
        is_show_privacy_policy: true,
      },
      company: { id: 2134284, timezone: 3, timezone_name: 'Europe/Moscow' },
      book_staff: [{ id: 5837289, bookable: true }],
      book_dates: {
        booking_dates: path.includes('service_ids[]=' + (changed.id ?? 34609850) + '&')
          ? [date]
          : [],
      },
      book_times: [{ time: '13:30', datetime: date + 'T13:30:00+03:00', seance_length: 10800 }],
      book_services: {
        services: [
          {
            id: 34609850,
            title: 'Баня',
            comment: 'Стоимость — 100 ₽. Условия.',
            active: 1,
            price_min: 100,
            price_max: 100,
            prepaid: 'forbidden',
            discount: 0,
            seance_length: 10800,
            ...changed,
          },
        ],
      },
    }
    const key = path.split('/')[3]
    if (!result[key]) throw Error()
    return result[key]
  }
  return get as Read
}
const query = (date: string) => new URLSearchParams({ kind: 'bath', hours: '3', date })
describe('isolated partner reads', () => {
  it.each([
    ['11:59:59', '2026-12-20'],
    ['12:00:00', '2026-12-21'],
  ])(
    'applies Moscow check-in cutoff at %s without asserting vacancies',
    async (clock, expected) => {
      const d = '2026-12-31'
      const info = await inspectLive(
        sample(d),
        query(d),
        Date.parse('2026-12-20T' + clock + '+03:00'),
      )
      expect(info.stayTiming).toEqual({
        zone: 'Europe/Moscow',
        checkIn: '12:00',
        checkOut: '12:00',
        earliestArrival: expected,
      })
      expect(info).not.toHaveProperty('houseAmount')
      expect(info).not.toHaveProperty('houseSlots')
    },
  )
  it.each(['2026-12-31', '2027-01-11'])('normal %s', async (d) => {
    expect(await inspectLive(sample(d), query(d), now)).toMatchObject({
      amount: 100,
      extra: null,
      times: ['13:30'],
      houseTerms: [],
      image: null,
    })
  })
  it.each(['01', '02', '03', '04', '10'])(
    'uses a unique dated offer for %s January',
    async (day) => {
      const d = '2027-01-' + day
      const id = day <= '03' ? 34754595 : 34754610
      const current = sample(d, {
        id,
        title: day <= '03' ? 'Баня · 1–3 января' : 'Баня · 4–10 января',
        price_min: 123,
        price_max: 123,
        comment: 'Стоимость — 123 ₽.',
      })
      expect(await inspectLive(current, query(d), now)).toMatchObject({
        amount: 123,
        times: ['13:30'],
      })
      await expect(inspectLive(sample(d), query(d), now)).rejects.toThrow()
      const overlap = (async (path: string) =>
        path.includes('book_dates') ? { booking_dates: [d] } : current(path)) as Read
      expect(await inspectLive(overlap, query(d), now)).toMatchObject({ amount: null, times: [] })
      const duplicate = (async (path: string) =>
        path.includes('book_services')
          ? {
              services: [
                { id, active: 1 },
                { id: 34609850, active: 1 },
              ],
            }
          : current(path)) as Read
      await expect(inspectLive(duplicate, query(d), now)).rejects.toThrow()
    },
  )
  it('fails closed on changed price, failure, invalid duration or service', async () => {
    const d = '2026-12-31'
    expect((await inspectLive(sample(d, { price_max: 200 }), query(d), now)).amount).toBeNull()
    await expect(
      inspectLive(
        async () => {
          throw Error()
        },
        query(d),
        now,
      ),
    ).rejects.toThrow()
    await expect(inspectLive(sample(d, { seance_length: 900 }), query(d), now)).rejects.toThrow()
    for (const extra of ['&id=1', '&hours=4', '&kind=gazebo', '&time=26:60'])
      await expect(
        inspectLive(sample(d), new URLSearchParams(query(d) + extra), now),
      ).rejects.toThrow()
  })
})

it('exposes only GET and fails closed without a partner key or on an upstream error', async () => {
  expect(Object.keys(route).sort()).toEqual(['GET', 'dynamic'])
  const request = new Request(
    'https://ienevo-bereg.ru/booking-view-e4eba6a44e444aa0/data?kind=bath&hours=3',
  )
  const http = vi.fn().mockRejectedValue(new Error('private details'))
  vi.stubGlobal('fetch', http)
  try {
    vi.stubEnv('YCLIENTS_PARTNER_TOKEN', '')
    const missing = await route.GET(request)
    expect(missing.status).toBe(503)
    expect(http).not.toHaveBeenCalled()
    vi.stubEnv('YCLIENTS_PARTNER_TOKEN', 'fixture-only')
    const unavailable = await route.GET(request)
    expect(unavailable.status).toBe(502)
    expect(unavailable.headers.get('cache-control')).toContain('no-store')
    expect(await unavailable.json()).toEqual({})
    expect(http).toHaveBeenCalledOnce()
    expect(http.mock.calls[0][0]).toBe('https://partner-api.yclients.ru/api/v1/bookform/2463882')
    expect(http.mock.calls[0][1].method ?? 'GET').toBe('GET')
  } finally {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})

it('deduplicates shared requests for one day, isolates missing offers, never caches across requests', async () => {
  const date = '2026-12-31'
  const read = vi.fn(sample(date))
  const q = new URLSearchParams({ kind: 'all', hours: '3', date })
  const day = await inspectDay(read as Read, q, now)
  expect(day.bath?.amount).toBe(100)
  expect(day.tub).toBeNull()
  expect(day.gazebo).toBeNull()
  const paths = read.mock.calls.map(([p]) => p)
  expect(new Set(paths).size).toBe(paths.length)
  expect(paths.filter((p) => p.includes('/book_times/'))).toHaveLength(3)
  await inspectDay(read as Read, q, now)
  expect(read.mock.calls).toHaveLength(paths.length * 2)
  await expect(
    inspectDay(
      async () => {
        throw Error()
      },
      q,
      now,
    ),
  ).rejects.toThrow()
  q.set('time', '13:30')
  await expect(inspectDay(read as Read, q, now)).rejects.toThrow()
})
