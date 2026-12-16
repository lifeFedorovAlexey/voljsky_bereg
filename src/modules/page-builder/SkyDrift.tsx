'use client'

import { useEffect, useRef } from 'react'

export type SkySource = { element: HTMLImageElement; src: string }

const skyHeight = 0.32
const driftCycleMs = 38_000
const frameIntervalMs = 50

function smoothstep(start: number, end: number, position: number) {
  const t = Math.min(1, Math.max(0, (position - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function driftField(width: number, height: number, protectMoon: boolean) {
  const field = new Float32Array(width * height)
  for (let row = 0; row < height; row++) {
    const y = (row / height) * skyHeight
    const vertical = 1 - smoothstep(.06, .28, y)
    for (let column = 0; column < width; column++) {
      const x = column / Math.max(1, width - 1)
      const edge = smoothstep(0, .14, Math.min(x, 1 - x))
      const moon = protectMoon ? smoothstep(.55, 1, Math.hypot((x - .111) / .12, (y - .235) / .16)) : 1
      field[row * width + column] = vertical * edge * moon
    }
  }
  return field
}

function warpSky(source: Uint8ClampedArray, target: Uint8ClampedArray, field: Float32Array, distance: number) {
  for (let pixel = 0; pixel < field.length; pixel++) {
    if (field[pixel] === 0) continue
    const offset = field[pixel] * distance
    const wholePixels = Math.floor(offset)
    const mix = offset - wholePixels
    const from = (pixel + wholePixels) * 4
    const to = pixel * 4
    target[to] = source[from] + (source[from + 4] - source[from]) * mix
    target[to + 1] = source[from + 1] + (source[from + 5] - source[from + 1]) * mix
    target[to + 2] = source[from + 2] + (source[from + 6] - source[from + 2]) * mix
  }
}

function createSkyRenderer(canvas: HTMLCanvasElement, photo: HTMLImageElement, protectMoon: boolean) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !photo.naturalWidth || !photo.naturalHeight) return null
  if (!photo.crossOrigin && new URL(photo.currentSrc).origin !== window.location.origin) return null

  const width = Math.min(photo.naturalWidth, 1100)
  const imageHeight = photo.naturalHeight * width / photo.naturalWidth
  const height = Math.max(1, Math.round(imageHeight * skyHeight))
  canvas.width = width
  canvas.height = height
  // Draw the whole responsive resource and let the canvas clip it to the sky.
  ctx.drawImage(photo, 0, 0, width, imageHeight)
  const frame = ctx.getImageData(0, 0, width, height)
  const original = frame.data.slice()
  const field = driftField(width, height, protectMoon)

  return (elapsed: number) => {
    const progress = Math.sin(elapsed / driftCycleMs * 2 * Math.PI)
    warpSky(original, frame.data, field, -progress * width * .027)
    ctx.putImageData(frame, 0, 0)
  }
}

export function SkyDrift({ source, running, protectMoon }: { source: SkySource; running: boolean; protectMoon: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const render = useRef<ReturnType<typeof createSkyRenderer>>(null)
  const elapsed = useRef(0)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    render.current = createSkyRenderer(element, source.element, protectMoon)
    elapsed.current = 0
  }, [source, protectMoon])

  useEffect(() => {
    const draw = render.current
    if (!running || !draw) return

    let previous: number | undefined
    let request: number
    const tick = (time: number) => {
      previous ??= time
      if (time - previous >= frameIntervalMs) {
        elapsed.current += time - previous
        previous = time
        draw(elapsed.current)
      }
      request = window.requestAnimationFrame(tick)
    }
    request = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(request)
  }, [source, protectMoon, running])

  return <canvas ref={canvas} style={{ height: `${skyHeight * 100}%` }} />
}
