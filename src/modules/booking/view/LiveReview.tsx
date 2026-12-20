'use client'
import React, { useEffect, useState } from 'react'
import { Calendar } from './Calendar'
import { shift, variants, type Kind } from './availability'
import type { Inspection } from './live'
import { serviceNames } from './widgetCopy'
import './preview.css'
import { houses } from './houseInfo'
async function load(
  kind: Kind,
  date: string,
  time = '',
  signal?: AbortSignal,
): Promise<Inspection> {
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
function Photo({ src, alt }: { src?: string | null; alt: string }) {
  return (
    <div style={{ aspectRatio: '601/280', width: '100%', flex: 'none' }}>
      {src && (
        // Exact public gallery file, with no Next image proxy or third-party request.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={alt}
          style={{ aspectRatio: 'auto', width: '100%', height: 'auto', objectFit: 'contain' }}
        />
      )}
    </div>
  )
}
export function LiveReview() {
  const [homeIndex, showHome] = useState(0)
  const home = houses[homeIndex]
  const [kind, select] = useState<Kind>('bath')
  const [date, setDate] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [time, pick] = useState('')
  const [all, expand] = useState(false)
  const [data, update] = useState<Inspection>()
  const [calendar, remember] = useState<Inspection>()
  const [error, fail] = useState(false)
  const [version, retry] = useState(0)
  const [floor, hold] = useState(0)
  useEffect(() => {
    const release = () => {
      if (!window.scrollY) hold(0)
    }
    window.addEventListener('scroll', release)
    return () => window.removeEventListener('scroll', release)
  }, [])
  function reset() {
    hold(window.scrollY + window.innerHeight)
    update(undefined)
    pick('')
    expand(false)
    fail(false)
  }
  useEffect(() => {
    const controller = new AbortController()
    load(kind, date, time, controller.signal)
      .then((x) => {
        if (controller.signal.aborted) return
        update(x)
        remember(x)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          remember(undefined)
          fail(true)
        }
      })
    return () => controller.abort()
  }, [date, kind, time, version])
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
    <main className="booking-review" style={{ minHeight: floor, overflowAnchor: 'none' }}>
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
          <Photo
            src={
              data?.image ||
              '/booking-view-e4eba6a44e444aa0/' +
                { bath: 34609850, tub: 34609785, gazebo: 34609890 }[kind] +
                '.png'
            }
            alt={data?.title || ''}
          />
          <div className="options variants" role="group" aria-label="Баня и беседка">
            {variants.map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => {
                  if (kind !== k) {
                    reset()
                    select(k)
                  }
                }}
              >
                {serviceNames[k]}
              </button>
            ))}
          </div>
          <section>
            <h2>{data?.title || serviceNames[kind]}</h2>
            <strong aria-live="polite">
              {error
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
            {data && (
              <>
                <h3>Свободное время по МСК</h3>
                <div className="options">
                  {data.times.length
                    ? data.times.slice(0, all ? undefined : 6).map((t) => (
                        <button
                          key={t}
                          aria-pressed={data.slot === t}
                          onClick={() => {
                            if (data.slot !== t) {
                              hold(window.scrollY + window.innerHeight)
                              update(undefined)
                              pick(t)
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
        </article>
        <article>
          <Photo
            src="/booking-view-e4eba6a44e444aa0/34610030.png"
            alt="Спальня из общей карточки домиков"
          />
          <div className="options variants home-options" role="group" aria-label="Домики">
            {houses.map((h, i) => (
              <button
                type="button"
                key={h.name}
                aria-pressed={i === homeIndex}
                onClick={() => {
                  hold(window.scrollY + window.innerHeight)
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
            <ul>{lines(data?.houseTerms)}</ul>
            {fields}
          </section>
        </article>
      </div>
    </main>
  )
}
