'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, SyntheticEvent } from 'react'

import autumn from '@/assets/seasonal/autumn.webp'
import night from '@/assets/seasonal/night.webp'
import spring from '@/assets/seasonal/spring.webp'
import winter from '@/assets/seasonal/winter.webp'
import sailboat from '@/assets/seasonal/sailboat.webp'

import { SkyDrift } from './SkyDrift'
import type { SkySource } from './SkyDrift'

const seasons = [
  { key: 'summer', label: 'Лето', image: null },
  { key: 'autumn', label: 'Осень', image: autumn },
  { key: 'winter', label: 'Зима', image: winter },
  { key: 'spring', label: 'Весна', image: spring },
  { key: 'night', label: 'Иенево при луне', image: night },
] as const

const holdTime = 10_000
const summerHoldTime = 20_000

export function SeasonalCover({ animated, children, sizes }: { animated: boolean; children: ReactNode; sizes: string }) {
  const figure = useRef<HTMLElement>(null)
  const [requested, setRequested] = useState([0])
  const [sources, setSources] = useState<Record<number, SkySource>>({})
  const [failed, setFailed] = useState<number[]>([])
  const [frame, setFrame] = useState({ active: 0, previous: 0 })
  const [pending, setPending] = useState<number | null>(null)
  const [reducedMotion, setReducedMotion] = useState(true)
  const [inView, setInView] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)

  const running = animated && !reducedMotion && inView && tabVisible
  const current = seasons[frame.active]

  useEffect(() => {
    if (!animated) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setReducedMotion(motion.matches)
    const updateVisibility = () => setTabVisible(!document.hidden)
    updateMotion()
    updateVisibility()

    const visible = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
    }, { threshold: 0.18 })
    if (figure.current) visible.observe(figure.current)
    motion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)

    // The CMS image may have finished before React attaches the load listener.
    const original = figure.current?.querySelector<HTMLImageElement>('[data-season-index="0"] img')
    if (original?.complete && original.currentSrc) {
      const src = original.currentSrc
      setSources(previous => previous[0]?.src === src ? previous : { ...previous, 0: { element: original, src } })
    }

    return () => {
      visible.disconnect()
      motion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [animated])

  useEffect(() => {
    if (!running) return
    if (pending !== null) {
      if (failed.includes(pending)) {
        const skip = window.setTimeout(() => setPending(null), 0)
        return () => window.clearTimeout(skip)
      }
      if (!sources[pending]) return

      const nextFrame = window.requestAnimationFrame(() => {
        setFrame({ active: pending, previous: frame.active })
        setPending(null)
      })
      return () => window.cancelAnimationFrame(nextFrame)
    }

    const nextIndex = seasons.map((_, offset) => (frame.active + offset + 1) % seasons.length)
      .find(index => index !== frame.active && !failed.includes(index))
    if (nextIndex === undefined) return

    const advance = window.setTimeout(() => {
      setRequested(indices => indices.includes(nextIndex) ? indices : [...indices, nextIndex])
      setPending(nextIndex)
    }, frame.active === 0 ? summerHoldTime : holdTime)
    return () => window.clearTimeout(advance)
  }, [failed, frame.active, pending, running, sources])

  function rememberSource(event: SyntheticEvent<HTMLDivElement>) {
    const image = event.target
    if (!(image instanceof HTMLImageElement)) return
    const layer = image.closest<HTMLElement>('[data-season-index]')
    const index = Number(layer?.dataset.seasonIndex)
    if (!Number.isInteger(index) || !image.currentSrc) return
    const src = image.currentSrc
    setSources(previous => previous[index]?.src === src ? previous : { ...previous, [index]: { element: image, src } })
  }

  return (
    <figure className="vb-cover-figure" ref={figure}>
      <div
        className="vb-hero__media vb-seasonal-cover"
        data-current-season={current.key}
        data-motion={running ? 'running' : 'paused'}
        style={{ '--cover-boat-duration': `${summerHoldTime}ms` } as CSSProperties}
        onLoadCapture={animated ? rememberSource : undefined}
      >
        {seasons.map((season, index) => {
          if (!requested.includes(index)) return null
          const active = frame.active === index
          const previous = frame.previous === index
          const sky = sources[index]

          return (
            <div
              aria-hidden={!active}
              className={`vb-seasonal-cover__frame${active ? ' is-current' : previous ? ' is-previous' : ''}`}
              data-season={season.key}
              data-season-index={index}
              key={season.key}
            >
              {season.image ? (
                <Image
                  alt=""
                  loading="eager"
                  onError={() => setFailed(indices => indices.includes(index) ? indices : [...indices, index])}
                  quality={75}
                  sizes={sizes}
                  src={season.image}
                />
              ) : children}
              {sky && (active || previous) && !reducedMotion && (
                <span aria-hidden="true" className="vb-seasonal-cover__sky">
                  <span className="vb-seasonal-cover__scene">
                    <SkyDrift source={sky} running={running && active} protectMoon={season.key === 'night'} />
                  </span>
                </span>
              )}
            </div>
          )
        })}
        {animated && frame.active === 0 && !reducedMotion && (
          <span aria-hidden="true" className="vb-seasonal-cover__scene vb-seasonal-cover__boat-path">
            <span className="vb-seasonal-cover__boat">
              <Image alt="" height={144} loading="lazy" src={sailboat} unoptimized width={108} />
            </span>
          </span>
        )}
      </div>
      {animated && (
        <figcaption className="sr-only">
          {current.image ? `${current.label} · визуализация` : 'Летний закат на Волге'}
        </figcaption>
      )}
    </figure>
  )
}
