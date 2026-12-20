'use client'
import React, { useEffect, useRef, useState } from 'react'
import { Calendar } from './Calendar'
import { localDay, shift, variants, type Kind } from './availability'
import type { Inspection, DayOffers } from './live'
import { serviceNames } from './widgetCopy'
import './preview.css'
import { stayPreferences } from './stayTiming'
import { houses } from './houseInfo'
async function load<K extends Kind | 'all'>(
  kind: K,
  date: string,
  time = '',
  signal?: AbortSignal,
): Promise<K extends Kind ? Inspection : DayOffers> {
  const q = new URLSearchParams({ kind, hours: '3' })
  if (date) q.set('date', date)
  if (time) q.set('time', time)
  const response = await fetch('/booking-view-e4eba6a44e444aa0/data?' + q, {
    signal,
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw Error()
  return response.json()
}
const photos = { bath: 34609850, tub: 34609785, gazebo: 34609890, homes: 34610030 }
function Photo({
  name,
  visible,
  ready,
}: {
  name: keyof typeof photos
  visible: boolean
  ready?: () => void
}) {
  const ref = useRef<HTMLImageElement>(null)
  const [fallback, setFallback] = useState(false)
  // A cached image may already have finished before hydration attaches onLoad.
  useEffect(() => {
    const image = ref.current
    if (!image || !ready) return
    let current = true
    const done = () => {
      if (current && image.complete && image.naturalWidth) ready()
    }
    const prepare = () => {
      if (image.decode) void image.decode().then(done, done)
      else done()
    }
    const failed = () => {
      if (current && !fallback) setFallback(true)
    }
    image.addEventListener('load', prepare)
    image.addEventListener('error', failed)
    if (image.complete) {
      if (image.naturalWidth) prepare()
      else failed()
    }
    return () => {
      current = false
      image.removeEventListener('load', prepare)
      image.removeEventListener('error', failed)
    }
  }, [ready, fallback])
  const src = '/booking-view-e4eba6a44e444aa0/' + photos[name]
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src + (fallback ? '.png' : '.webp')}
      srcSet={fallback ? undefined : src + '-360.webp 360w, ' + src + '.webp 601w'}
      sizes="(max-width: 760px) calc(100vw - 24px), (max-width: 1160px) calc(50vw - 35px), 545px"
      width={601}
      height={280}
      loading="eager"
      alt={name === 'homes' ? 'Спальня из общей карточки домиков' : serviceNames[name]}
      aria-hidden={!visible}
    />
  )
}
export function LiveReview({ serverNow }: { serverNow: number }) {
  const [homeIndex, showHome] = useState(0)
  const home = houses[homeIndex]
  const [kind, select] = useState<Kind>('bath')
  const [date, setDate] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [ready, decoded] = useState<Partial<Record<Kind, boolean>>>({})
  const [all, expand] = useState(false)
  const [offers, update] = useState<DayOffers>()
  // Date navigation must not depend on having a quote for today.
  const [context, remember] = useState<
    Pick<Inspection, 'today' | 'date' | 'stayTiming' | 'houseTerms'>
  >(() => ({
    today: localDay(serverNow),
    date: localDay(serverNow),
    stayTiming: stayPreferences(serverNow),
  }))
  const [version, retry] = useState(0)
  const [pending, wait] = useState<Partial<Record<Kind, string>>>({})
  const requests = useRef<Partial<Record<Kind, AbortController>>>({})
  const completed = useRef<Partial<Record<Kind, Inspection | null>>>({})
  const panels = useRef<HTMLDivElement>(null)
  const [reserved, reserve] = useState<number>()
  const calendar = offers?.[kind] || { ...context, date: date || context.date, dates: [] }
  function reset() {
    Object.values(requests.current).forEach((request) => request.abort())
    requests.current = {}
    completed.current = {}
    wait({})
    update(undefined)
    expand(false)
  }
  useEffect(
    () => () => {
      Object.values(requests.current).forEach((request) => request.abort())
    },
    [],
  )
  useEffect(() => {
    const atStart = { ...completed.current }
    const controller = new AbortController()
    const signal = controller.signal
    const expiry = setTimeout(reset, 10000)
    let timer: ReturnType<typeof setTimeout>
    load('all', date, '', signal)
      .then((result) => {
        if (signal.aborted) return
        const first = variants.map((k) => result[k]).find(Boolean)
        if (!first || variants.some((k) => result[k] && result[k]?.date !== (date || first.date)))
          throw Error()
        clearTimeout(expiry)
        // A later per-slot result must win over an older automatic day refresh.
        for (const k of variants) {
          const checked = completed.current[k]
          if (
            checked !== undefined &&
            checked !== atStart[k] &&
            (!checked || checked.date === first.date)
          )
            result[k] = checked
        }
        update(result)
        remember(first)
        timer = setTimeout(() => {
          retry((n) => n + 1)
        }, 50000)
      })
      .catch(() => {
        clearTimeout(expiry)
        if (!signal.aborted) update({ bath: null, tub: null, gazebo: null })
      })
    return () => {
      controller.abort()
      clearTimeout(expiry)
      clearTimeout(timer)
    }
  }, [date, version])
  function pick(k: Kind, day: string, t: string) {
    if (pending[k] === t) return
    requests.current[k]?.abort()
    if (offers?.[k]?.slot === t) {
      wait((prev) => ({ ...prev, [k]: undefined }))
      return
    }
    const controller = new AbortController()
    requests.current[k] = controller
    wait((prev) => ({ ...prev, [k]: t }))
    // Highlight synchronously. Only the final choice in a burst needs a quote.
    const timer = setTimeout(async () => {
      const next = await load(k, day, t, controller.signal).catch(() => null)
      if (controller.signal.aborted) return
      wait((prev) => ({ ...prev, [k]: undefined }))
      const verified = next?.date === day && (!next.slot || next.slot === t) ? next : null
      completed.current[k] = verified
      update((prev) => prev && { ...prev, [k]: verified })
    }, 140)
    controller.signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  }
  const today = calendar?.today || ''
  const last = today && shift(today, 180)
  const lastArrival = last && shift(last, -2)
  const requested = checkIn || date || calendar?.date || ''
  const earliest = calendar?.stayTiming.earliestArrival || ''
  const arrival =
    requested < earliest ? earliest : requested > lastArrival ? lastArrival : requested
  const minimum = arrival && shift(arrival, 2)
  const departure = checkOut >= minimum ? checkOut : minimum
  useEffect(() => {
    if (minimum && checkOut < minimum) setCheckOut(minimum)
  }, [minimum, checkOut])
  const active = kind
  const fields = calendar && (
    <div className="stay-range">
      <Calendar
        field="Заезд"
        time={calendar.stayTiming.checkIn}
        latest={lastArrival}
        data={{ date: arrival, today: earliest, dates: [] }}
        choose={setCheckIn}
        month={async () => []}
      />
      <Calendar
        field="Выезд"
        time={calendar.stayTiming.checkOut}
        latest={last}
        data={{ date: departure, today: minimum, dates: [] }}
        choose={setCheckOut}
        month={async () => []}
      />
    </div>
  )
  const lines = (terms?: string[]) =>
    terms?.map((t) => <li key={t}>{t.replace(/(\d) (?=\d{3}\b|₽)/g, '$1\u00a0')}</li>)
  return (
    <main className="booking-review">
      <div className="line">
        <div>
          <small>Только просмотр · Запись отключена</small>
          <h1>Выбрать услуги</h1>
        </div>
        {calendar && (
          <Calendar
            data={calendar}
            choose={(d) => {
              if (d <= lastArrival) setCheckIn(d)
              if (d !== calendar.date) {
                reserve(all ? undefined : panels.current?.offsetHeight)
                reset()
                setDate(d)
              }
            }}
            month={(d) => load(kind, d).then((x) => x.dates)}
          />
        )}
      </div>
      <div className="columns">
        <article>
          <div className="photos">
            {variants.map((k) => (
              <Photo
                key={k}
                name={k}
                visible={kind === k}
                ready={ready[k] ? undefined : () => decoded((prev) => ({ ...prev, [k]: true }))}
              />
            ))}
          </div>
          <div className="options variants" role="group" aria-label="Баня и беседка">
            {variants.map((k) => (
              <button
                key={k}
                disabled={!ready[k] && kind !== k}
                aria-pressed={kind === k}
                onClick={() => {
                  if (kind !== k) {
                    select(k)
                  }
                }}
              >
                {serviceNames[k]}
              </button>
            ))}
          </div>
          <div className="panels" ref={panels} style={{ minHeight: offers ? undefined : reserved }}>
            {variants.map((kind) => {
              const data = offers?.[kind]
              const error = data === null
              const checking = pending[kind]
              const selected = checking ?? data?.slot
              return (
                <section key={kind} aria-hidden={kind !== active}>
                  <h2>{data?.title || serviceNames[kind]}</h2>
                  <strong aria-live="polite">
                    {checking
                      ? 'Проверяем…'
                      : error
                        ? 'Не удалось проверить стоимость и время'
                        : !data
                          ? 'Проверяем…'
                          : data.amount
                            ? data.amount.toLocaleString('ru-RU') + ' ₽ за ' + data.hours + ' ч'
                            : data.reason === 'holiday'
                              ? 'Праздничная цена не подтверждена'
                              : data.reason === 'empty'
                                ? 'На это время нет предложения'
                                : 'Цена не подтверждена'}
                  </strong>
                  {error && (
                    <button
                      onClick={() => {
                        reset()
                        retry(version + 1)
                      }}
                    >
                      Попробовать снова
                    </button>
                  )}
                  <ul>{lines(data?.terms)}</ul>
                  {!offers && <h3 aria-busy="true">Свободное время по МСК</h3>}
                  {data && (
                    <>
                      <h3 aria-busy={!!checking}>Свободное время по МСК</h3>
                      <div className="options">
                        {data.times.length
                          ? data.times.slice(0, all ? undefined : 6).map((t) => (
                              <button
                                key={t}
                                aria-pressed={selected === t}
                                onClick={() => {
                                  if (selected !== t) {
                                    pick(kind, data.date, t)
                                  }
                                }}
                              >
                                {t}
                              </button>
                            ))
                          : 'Свободных стартов нет'}
                        {data.times.length > 6 && (
                          <button onClick={() => expand(!all)}>
                            {all ? 'Свернуть' : 'Показать всё время'}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                  {data?.amount && data.slot && (
                    <button type="button" className="cta" disabled>
                      {kind === 'gazebo' ? 'Забронировать беседку' : 'Записаться на баню'}
                    </button>
                  )}
                </section>
              )
            })}
          </div>
        </article>
        <article>
          <div className="photos">
            <Photo name="homes" visible />
          </div>
          <div className="options variants home-options" role="group" aria-label="Домики">
            {houses.map((h, i) => (
              <button
                type="button"
                key={h.name}
                aria-pressed={i === homeIndex}
                onClick={() => {
                  showHome(i)
                }}
              >
                {h.name}
              </button>
            ))}
          </div>
          <section aria-live="polite">
            <h2>{home.name}</h2>
            <strong>{home.features.join(' · ')}</strong>
            <ul>{lines(context?.houseTerms)}</ul>
            {fields}
          </section>
        </article>
      </div>
    </main>
  )
}
