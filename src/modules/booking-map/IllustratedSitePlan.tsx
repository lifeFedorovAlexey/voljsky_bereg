'use client'

import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Anchor,
  ArrowDownLeft,
  ArrowUpRight,
  Compass,
  Fish,
  Armchair,
  House,
  Sailboat,
  Trees,
  X,
} from 'lucide-react'

import { getBookableMapObject, normalizeBookingMap } from './model'
import { sitePlanFilters, sitePlanPlaces, type SitePlanCategory } from './sitePlan'
import styles from './IllustratedSitePlan.module.css'

const icons = { houses: House, piers: Anchor, club: Sailboat }
const categoryLabels = { houses: 'Жизнь у реки', piers: 'На большой воде', club: 'Место встречи' }

export function IllustratedSitePlan({ value }: { value?: unknown }) {
  const [filter, setFilter] = useState<'all' | SitePlanCategory>('all')
  const [selectedID, setSelectedID] = useState<string | null>(null)
  const [boundaries, setBoundaries] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const lastMarker = useRef<HTMLButtonElement | null>(null)
  const cardID = useId()
  const map = useMemo(() => normalizeBookingMap(value), [value])
  const selected = sitePlanPlaces.find((place) => place.id === selectedID)
  const record = map.objects.find((object) => object.id === selectedID)
  const bookable = record && getBookableMapObject(record)
  const visiblePlaces = sitePlanPlaces.filter(
    (place) =>
      filter === 'all' ||
      place.category === filter ||
      (filter === 'club' && place.id === 'site-plan-club-pier'),
  )

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const target = filter === 'club' ? { x: 0.76, y: 0.7 } : { x: 0.43, y: 0.46 }
    element.scrollTo?.({
      left: filter === 'all' ? 0 : element.scrollWidth * target.x - element.clientWidth / 2,
      top: filter === 'all' ? 0 : element.scrollHeight * target.y - element.clientHeight / 2,
      behavior: 'smooth',
    })
  }, [filter])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedID(null)
        lastMarker.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={styles.plan}>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Показать на плане">
          {sitePlanFilters.map((item) => {
            const Icon = item.id === 'all' ? Trees : icons[item.id]
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => {
                  setFilter(item.id)
                  setSelectedID(null)
                }}
              >
                <Icon size={16} aria-hidden="true" />
                {item.label}
              </button>
            )
          })}
        </div>
        <span className={styles.hint}>
          Выберите место на карте <ArrowDownLeft size={16} aria-hidden="true" />
        </span>
      </div>

      <div className={styles.frame}>
        <div
          className={styles.viewport}
          ref={viewport}
          tabIndex={0}
          aria-label="План территории. Прокрутите, чтобы переместить карту, или выберите объект."
          onPointerDown={(event) => {
            if (
              event.pointerType !== 'mouse' ||
              event.button !== 0 ||
              (event.target as HTMLElement).closest('button')
            )
              return
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              left: event.currentTarget.scrollLeft,
              top: event.currentTarget.scrollTop,
            }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            if (!drag.current) return
            event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x)
            event.currentTarget.scrollTop = drag.current.top - (event.clientY - drag.current.y)
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onLostPointerCapture={() => {
            drag.current = null
          }}
        >
          <div className={styles.canvas} style={{ width: '100%', minWidth: '760px' }}>
            {/* A native image keeps the background and percentage-based markers in one coordinate system. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.landscape}
              src="/images/site-plan/ienevo-masterplan.webp?v=shore-yacht-6"
              width={1536}
              height={1024}
              alt="Песчаный берег Волги: домики в зелени, лодочный причал, рыбаки, шезлонги у воды и яхт-клуб с парусными яхтами"
              draggable={false}
            />
            <svg
              className={styles.zones}
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className={boundaries ? styles.boundaryVisible : styles.boundary}
                d="M80 280 L330 20 L600 330 L860 610 L860 650 L740 760 L620 850 L620 900 L580 940 L530 940 L250 650 Z"
              />
              {filter === 'club' && (
                <path
                  className={styles.clubZone}
                  d="M710 665 L762 607 Q824 620 892 709 L837 860 L740 787 L677 745 Z"
                />
              )}
            </svg>
            <div className={styles.river} aria-hidden="true">
              <span>Волга</span>
              <small>Время быть ближе к природе</small>
            </div>
            {visiblePlaces.map((place) => {
              const Icon =
                place.id === 'site-plan-pier-2'
                  ? Fish
                  : place.id === 'site-plan-pier-3'
                    ? Armchair
                    : icons[place.category]
              return (
                <button
                  type="button"
                  key={place.id}
                  className={`${styles.marker} ${styles[place.category]} ${selectedID === place.id ? styles.selected : ''}`}
                  style={{ left: `${place.x}%`, top: `${place.y}%` }}
                  aria-label={place.name}
                  aria-pressed={selectedID === place.id}
                  aria-controls={selectedID === place.id ? cardID : undefined}
                  onClick={(event) => {
                    lastMarker.current = event.currentTarget
                    setSelectedID(selectedID === place.id ? null : place.id)
                  }}
                >
                  {place.category !== 'houses' && <Icon size={17} aria-hidden="true" />}
                  <span>{place.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className={styles.compass} aria-hidden="true">
          <span>С</span>
          <Compass size={32} strokeWidth={1} />
          <span>Ю</span>
        </div>
        <div className={styles.mapBadge}>
          <strong>Иенево. Берег</strong>
        </div>

        <aside
          className={`${styles.card} ${selected ? styles.cardSelected : ''}`}
          id={cardID}
          aria-live="polite"
          aria-atomic="true"
        >
          {selected ? (
            <>
              <button
                type="button"
                className={styles.close}
                aria-label="Закрыть описание"
                onClick={() => {
                  setSelectedID(null)
                  lastMarker.current?.focus({ preventScroll: true })
                }}
              >
                <X size={18} />
              </button>
              <span className={styles.eyebrow}>{categoryLabels[selected.category]}</span>
              <h3>{record?.name || selected.name}</h3>
              <p>{record?.description || selected.description}</p>
              {record ? (
                <div className={styles.bookingInfo}>
                  <span>
                    {record.status === 'available'
                      ? 'Доступен для бронирования'
                      : record.status === 'reserved'
                        ? 'Забронирован'
                        : 'Недоступен для бронирования'}
                  </span>
                  {record.price && <strong>{record.price}</strong>}
                </div>
              ) : (
                <small className={styles.concept}>Концепция размещения</small>
              )}
              {bookable ? (
                <a
                  className={styles.action}
                  href={bookable.bookingHref}
                  target="_blank"
                  rel="noreferrer"
                >
                  Забронировать <ArrowUpRight size={17} />
                </a>
              ) : (
                <Link className={styles.action} href="/contacts#booking">
                  Узнать подробнее <ArrowUpRight size={17} />
                </Link>
              )}
            </>
          ) : (
            <>
              <span className={styles.eyebrow}>Ваше место у воды</span>
              <h3>
                Между лесом
                <br /> и большой рекой
              </h3>
              <p>Прогуляйтесь по территории: от тихих домиков в зелени до причалов и яхт-клуба.</p>
              <div className={styles.cardFoot}>
                <span>Вид сверху</span>
                <ArrowDownLeft size={22} strokeWidth={1} />
              </div>
            </>
          )}
        </aside>
      </div>

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.boundaryToggle}
          aria-pressed={boundaries}
          onClick={() => setBoundaries(!boundaries)}
        >
          <span />
          Граница территории
        </button>
        <div className={styles.legend}>
          <span>
            <i className={styles.pierDot} />
            Причалы
          </span>
          <span>
            <i className={styles.clubDot} />
            Яхт-клуб
          </span>
        </div>
        <p>Концептуальный генплан. Расположение и облик объектов могут уточняться.</p>
      </div>
    </div>
  )
}
