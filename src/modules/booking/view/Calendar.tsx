import { DialogClose } from './DialogClose'
import React, { useRef, useState } from 'react'
import { shift, validDay, type Availability } from './availability'
export const pretty = (day: string) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
export function Calendar({
  data,
  choose,
  month,
  field,
  time,
  latest,
}: {
  time?: string
  field?: 'Заезд' | 'Выезд'
  latest?: string
  data: Pick<Availability, 'date' | 'today' | 'dates'>
  choose: (day: string) => void
  month: (day: string) => Promise<string[]>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [cursor, set] = useState(data.date)
  const [dates, update] = useState<string[] | null>(data.dates)
  const [error, fail] = useState(false)
  const sequence = useRef(0)
  const first = cursor.slice(0, 7) + '-01'
  const start = new Date(first)
  const offset = (start.getUTCDay() + 6) % 7
  const next = shift(first, 32).slice(0, 7) + '-01'
  const last = shift(next, -1)
  const allowed = (day: string) => validDay(day, data.today) && (!latest || day <= latest)
  function move(day: string) {
    if (!allowed(day)) return
    set(day)
    if (!field && day.slice(0, 7) !== first.slice(0, 7)) {
      const id = ++sequence.current
      update(null)
      fail(false)
      month(day)
        .then((days) => {
          if (sequence.current === id) update(days)
        })
        .catch(() => {
          if (sequence.current === id) fail(true)
        })
    }
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLButtonElement>('[data-day="' + day + '"]')?.focus(),
    )
  }
  return (
    <>
      <button
        className="date"
        aria-haspopup="dialog"
        onClick={() => {
          sequence.current++
          set(data.date)
          update(data.dates)
          fail(false)
          ref.current?.showModal()
          requestAnimationFrame(() =>
            ref.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus(),
          )
        }}
      >
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2" />
        </svg>
        <span>
          <small>
            {field ?? 'Дата отдыха'}
            {field && time ? ' · ' + time : ''}
          </small>
          <span className="chosen-date">
            {field
              ? pretty(data.date)
              : new Date(data.date + 'T00:00:00Z').toLocaleDateString('ru-RU', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
          </span>
        </span>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="m4 7 5 5 5-5" />
        </svg>
      </button>
      <dialog ref={ref} aria-label={field ?? 'Дата бани и заезда'}>
        <div className="month-heading">
          <button
            aria-label="Предыдущий месяц"
            disabled={first <= data.today}
            onClick={() => move(shift(first, -1))}
          >
            ‹
          </button>
          <b aria-live="polite">
            {start.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </b>
          <button aria-label="Следующий месяц" disabled={!allowed(next)} onClick={() => move(next)}>
            ›
          </button>
          <DialogClose />
        </div>
        <div
          className="days"
          onKeyDown={(e) => {
            const step: Record<string, number> = {
              ArrowLeft: -1,
              ArrowRight: 1,
              ArrowUp: -7,
              ArrowDown: 7,
            }
            if (step[e.key]) {
              e.preventDefault()
              move(shift(cursor, step[e.key]))
            }
          }}
        >
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
            <span key={d}>{d}</span>
          ))}
          {Array.from({ length: Number(last.slice(-2)) }, (_, i) => {
            const day = shift(first, i),
              free = dates?.includes(day)
            return (
              <button
                key={day}
                data-day={day}
                tabIndex={cursor === day ? 0 : -1}
                aria-label={
                  field
                    ? pretty(day)
                    : pretty(day) + (free ? ', есть время' : ', нет подтверждённых стартов')
                }
                className={free ? 'free' : ''}
                aria-pressed={day === data.date}
                style={i ? {} : { gridColumnStart: offset + 1 }}
                disabled={!allowed(day)}
                onClick={() => {
                  choose(day)
                  ref.current?.close()
                }}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        {!field && (
          <p role="status">
            {error
              ? 'Не удалось проверить месяц'
              : dates
                ? 'Зелёным отмечены дни со свободным временем для выбранной услуги. Остальные даты можно проверить отдельно.'
                : 'Проверяем месяц…'}
          </p>
        )}
      </dialog>
    </>
  )
}
