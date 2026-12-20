import { stayTiming, stayPreferences } from './stayTiming'
import {
  InvalidChoice,
  localDay,
  starts,
  validDay,
  validId,
  variants,
  type Read,
  type Kind,
  type Availability,
} from './availability'
import { widgetLines, serviceNames } from './widgetCopy'
const mainForm = { company: 2134284, id: 2463882 } as const

const services = { bath: 34609850, tub: 34609785, gazebo: 34609890 }
const bathIds = [services.bath, 34754595, 34754610]
function visitService(kind: Kind, date: string) {
  if (kind !== 'bath' || date < '2027-01-01' || date > '2027-01-10') return services[kind]
  return date <= '2027-01-03' ? 34754595 : 34754610
}
const callback = 34610030
const staff = 5837289
const branch = mainForm.company
// Files reviewed visually against the public gallery, keyed by exact provider service and asset.
const gallery: Record<number, string> = {
  34609850: '8/87/875652a96d8e2f7_20261216213418.png',
  34609785: '5/59/59e5f69792918b5_20261216213147.png',
  34609890: 'e/ec/ec6d82d03f245c6_20261216213434.png',
}
function photo(s?: Service) {
  return s &&
    gallery[s.id] &&
    s.image === 'https://assets.yclients.com/gallery_service_image/basic/' + gallery[s.id]
    ? '/booking-view-e4eba6a44e444aa0/' + s.id + '.png'
    : null
}
type Service = {
  image?: string
  id: number
  title: string
  comment: string
  active: number
  seance_length: number
  price_min: number
  price_max: number
  discount: number
  prepaid: string
}
type Form = {
  company_id: number
  group_id: number
  phone_confirmation: boolean
  sms_enabled: boolean
  comment_required: boolean
  is_show_privacy_policy: boolean
}
export type Inspection = Availability & {
  stayTiming: ReturnType<typeof stayPreferences>
  image: string | null
  reason: 'holiday' | 'price' | 'empty' | null
  slot: string | null
}
export async function inspectLive(
  read: Read,
  params: URLSearchParams,
  now = Date.now(),
): Promise<Inspection> {
  const kind = params.get('kind') as Kind,
    today = localDay(now),
    date = params.get('date') ?? today,
    time = params.get('time')
  if (
    !variants.includes(kind) ||
    params.get('hours') !== '3' ||
    !validDay(date, today) ||
    (time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) ||
    [...params.keys()].some(
      (k) => !['kind', 'hours', 'date', 'time'].includes(k) || params.getAll(k).length !== 1,
    )
  )
    throw new InvalidChoice()
  const form = await read<Form>('/api/v1/bookform/' + mainForm.id)
  if (
    form.company_id !== branch ||
    form.group_id !== 0 ||
    typeof form.phone_confirmation !== 'boolean' ||
    typeof form.sms_enabled !== 'boolean' ||
    typeof form.comment_required !== 'boolean' ||
    typeof form.is_show_privacy_policy !== 'boolean' ||
    (form.phone_confirmation && !form.sms_enabled)
  )
    throw Error()
  const id = visitService(kind, date)
  const candidates = kind === 'bath' ? bathIds : [id]
  const query = '?service_ids[]=' + id
  const [company, resources] = await Promise.all([
    read<{ id: number; timezone: number; timezone_name: string }>(
      '/api/v1/company/' + branch + '/',
    ),
    read<{ id: number; bookable: boolean }[]>('/api/v1/book_staff/' + branch + query),
  ])
  if (
    company.id !== branch ||
    company.timezone_name !== stayTiming.zone ||
    company.timezone !== 3 ||
    !resources.some((r) => r.id === staff && r.bookable === true)
  )
    throw Error()
  const from = date.slice(0, 7) + '-01'
  const [calendars, raw] = await Promise.all([
    Promise.all(
      candidates.map(async (service) => ({
        service,
        calendar: await read<{ booking_dates: string[] }>(
          '/api/v1/book_dates/' +
            branch +
            '?service_ids[]=' +
            service +
            '&staff_id=' +
            staff +
            '&date=' +
            (from < today ? today : from),
        ),
      })),
    ),
    read<Parameters<typeof starts>[0]>(
      '/api/v1/book_times/' + branch + '/' + staff + '/' + date + query,
    ),
  ])
  if (
    !Array.isArray(raw) ||
    calendars.some(({ calendar }) => !Array.isArray(calendar.booking_dates))
  )
    throw Error()
  // A day must belong to exactly one advertised offer for this physical resource.
  const byDay = new Map<string, Set<number>>()
  for (const { service, calendar } of calendars)
    for (const d of calendar.booking_dates) {
      if (!validDay(d, today)) continue
      const ids = byDay.get(d) ?? new Set<number>()
      ids.add(service)
      byDay.set(d, ids)
    }
  const dates = [...byDay]
    .filter(([day, ids]) => ids.size === 1 && ids.has(visitService(kind, day)))
    .map(([day]) => day)
    .sort()
  const times = dates.includes(date) ? starts(raw, date, 3, now) : []
  const slot = time ? times.find((t) => t === time) : times[0]
  // Never manufacture midnight for book_services. A successful empty book_times
  // response is conclusive without a price query for a non-existent start.
  if (!slot) {
    if (raw.length && (!byDay.get(date)?.has(id) || (dates.includes(date) && !times.length)))
      throw Error()
    return {
      today,
      date,
      dates: raw.length ? dates : dates.filter((day) => day !== date),
      hours: 3,
      stayTiming: stayPreferences(now),
      title: serviceNames[kind],
      image: null,
      times: [],
      slot: null,
      amount: null,
      extra: null,
      terms: [],
      houseTerms: [],
      reason: 'empty',
    }
  }
  const catalog = await read<{ services: Service[] }>(
    '/api/v1/book_services/' +
      branch +
      '?staff_id=' +
      staff +
      '&datetime=' +
      encodeURIComponent(date + 'T' + slot + ':00+03:00'),
  )
  const matches = catalog.services.filter((s) => candidates.includes(s.id) && s.active === 1)
  const s = matches[0]
  if (
    matches.length !== 1 ||
    s.id !== id ||
    (id === services[kind]
      ? s.title !== serviceNames[kind]
      : s.title !== (id === 34754595 ? 'Баня · 1–3 января' : 'Баня · 4–10 января')) ||
    !s.comment ||
    /[<>]|https?:/i.test(s.comment) ||
    s.seance_length !== 10800
  )
    throw Error()
  const house = catalog.services.find(
    (x) =>
      x.id === callback &&
      x.active === 1 &&
      x.seance_length === 900 &&
      x.title.endsWith('подбор дат по телефону'),
  )
  const lines = s.comment
    .split(/(?:[\n•]+|(?<=[.!?])\s+)/u)
    .map((l) => l.trim())
    .filter(Boolean)
  const advertised = lines[0]?.match(/([0-9][0-9 \u00a0\u202f]*)\s*₽/u)?.[1]
  const agreed =
    !!advertised &&
    Number(advertised.replace(/\s/g, '')) === s.price_min &&
    s.price_min === s.price_max &&
    validId(s.price_min) &&
    s.discount === 0 &&
    s.prepaid === 'forbidden'
  const reason = !agreed ? 'price' : null
  const approved = reason ? [] : lines.filter((l) => !/(январ|декабр)/iu.test(l))
  return {
    image:
      kind === 'bath' && id !== services.bath && !s.image
        ? '/booking-view-e4eba6a44e444aa0/34609850.png'
        : photo(s),
    stayTiming: stayPreferences(now),
    today,
    date,
    dates,
    hours: 3,
    title: s.title,
    times: reason ? [] : times,
    amount: reason ? null : s.price_min,
    terms: widgetLines(s.comment, approved).filter(
      (l) => l !== lines[0] || !l.startsWith('Стоимость —'),
    ),
    houseTerms: widgetLines(house?.comment).filter((l) => !/(звонка|администратор)/iu.test(l)),
    extra: null,
    reason,
    slot: reason ? null : slot,
  }
}

export type DayOffers = Record<Kind, Inspection | null>

// Share only identical URLs within one request. No price or slot cache between visits.
export async function inspectDay(
  read: Read,
  params: URLSearchParams,
  now = Date.now(),
): Promise<DayOffers> {
  if (params.getAll('kind').length !== 1 || params.get('kind') !== 'all' || params.has('time'))
    throw new InvalidChoice()
  const pending = new Map<string, Promise<unknown>>()
  const once: Read = <T>(path: string) => {
    if (!pending.has(path)) pending.set(path, read(path))
    return pending.get(path) as Promise<T>
  }
  const result: DayOffers = { bath: null, tub: null, gazebo: null }
  await Promise.all(
    variants.map(async (kind) => {
      const q = new URLSearchParams(params)
      q.set('kind', kind)
      try {
        result[kind] = await inspectLive(once, q, now)
      } catch (e) {
        if (e instanceof InvalidChoice) throw e
      }
    }),
  )
  if (!Object.values(result).some(Boolean)) throw Error()
  return result
}
