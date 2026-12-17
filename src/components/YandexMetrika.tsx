'use client'

import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import styles from './YandexMetrika.module.css'

type Choice = 'allow' | 'deny' | 'ask'
type Command = (id: number, method: 'init' | 'hit' | 'destruct', ...args: unknown[]) => void
declare global {
  interface Window {
    ym?: Command
  }
}

const preference = 'ienevo.analytics.v1'

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(preference)
    if (value === 'allow' || value === 'deny') return value
  } catch {
    // The visitor may have disabled local storage.
  }
  return 'ask'
}

function loadTag(counterId: number): Command {
  if (!window.ym) {
    // Queue commands until the asynchronous Yandex tag takes over.
    const queue: unknown[][] = []
    window.ym = Object.assign(
      (...args: unknown[]) => { queue.push(args) },
      { a: queue, l: Date.now() },
    )
    const tag = document.createElement('script')
    tag.async = true
    tag.src = `https://mc.yandex.ru/metrika/tag.js?id=${counterId}`
    document.head.appendChild(tag)
  }
  return window.ym
}

export function YandexMetrika({ counterId }: { counterId: number }) {
  const pathname = usePathname()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [editing, setEditing] = useState(false)
  const previous = useRef('')

  useEffect(() => {
    if (location.origin !== 'https://ienevo-bereg.ru') return
    setChoice(readChoice())
    function sync(event: StorageEvent) {
      if (event.key === preference || event.key === null) setChoice(readChoice())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (choice !== 'allow') {
      if (previous.current) window.ym?.(counterId, 'destruct')
      previous.current = ''
      return
    }
    // Ignore fragment jumps and never send search terms or booking parameters.
    const url = location.origin + pathname
    if (previous.current === url) return
    const ym = loadTag(counterId)
    if (!previous.current) {
      ym(counterId, 'init', {
        defer: true,
        accurateTrackBounce: true,
        webvisor: false,
        clickmap: false,
        trackLinks: false,
      })
    }
    ym(counterId, 'hit', url, {
      referer: previous.current || document.referrer.split(/[?#]/)[0],
      title: document.title,
    })
    previous.current = url
  }, [choice, counterId, pathname])

  function choose(value: 'allow' | 'deny') {
    try {
      localStorage.setItem(preference, value)
    } catch {
      // Keep the choice in memory for this visit.
    }
    setChoice(value)
    setEditing(false)
  }

  if (choice === null) return null
  return (
    <>
      <button type="button" className={styles.settings} onClick={() => setEditing(true)}>
        Настройки аналитики
      </button>
      {(choice === 'ask' || editing) && createPortal(
        <section aria-label="Статистика посещений" className={styles.notice}>
          <p>
            С вашего разрешения{' '}
            <a href="https://yandex.ru/legal/confidential/" target="_blank" rel="noopener noreferrer">
              Яндекс Метрика
            </a>{' '}
            использует cookie и собирает данные об устройстве и просмотрах страниц. Это помогает
            нам улучшать сайт. Выбор можно изменить внизу страницы.
          </p>
          <div className={styles.actions}>
            <button type="button" onClick={() => choose('deny')}>Отказаться</button>
            <button type="button" onClick={() => choose('allow')}>Разрешить</button>
          </div>
        </section>,
        document.body,
      )}
    </>
  )
}
