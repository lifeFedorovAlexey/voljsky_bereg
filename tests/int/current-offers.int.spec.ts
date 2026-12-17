import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { currentOffers } from '@/collections/Pages/currentOffers'
import { blockRenderers } from '@/modules/page-builder/renderers'
import type { Page, PricingBlock } from '@/payload-types'
import content from '@/seed/content.json'

// Distinguish client-side routing from a plain anchor in the rendered markup.
vi.mock('next/link', () => ({ default: 'test-router-link' }))

const saved = (slug: string, layout: Page['layout']) => ({ slug, layout }) as Page
const priceBlock = (anchor: string, prices: string[]): PricingBlock => ({
  blockType: 'pricing', anchor, title: 'Новый год',
  items: prices.map(price => ({ title: 'Тариф', price })),
})
const displayPrices = (page: Page) => page.layout
  .filter(block => block.blockType === 'pricing')
  .map(block => renderToStaticMarkup(createElement(blockRenderers.pricing, block)))
  .join(' ').replace(/\s/g, ' ')

describe('Service content on existing and new sites', () => {
  it.each([['home', 'home-stays'], ['stays', 'stays']])('updates both %s cottages and keeps local links and photos', (slug, anchor) => {
    const original = saved(slug, [{
      blockType: 'stays', anchor, title: 'Сравнить домики',
      items: [
        { name: 'Дом у воды', bedrooms: 2, capacity: 6, image: 98, bookingUrl: '/contacts' },
        { name: 'Тихий дом', bedrooms: 1, capacity: 4 },
      ],
    }])
    const page = currentOffers(original)
    expect(page.layout[0]).toMatchObject({
      description: expect.stringContaining('раскладушк'),
      items: [{ bedrooms: 1, capacity: 2, image: 98, bookingUrl: '/contacts' }, { bedrooms: 1, capacity: 2 }],
    })
    expect(original.layout[0]).toMatchObject({ title: 'Сравнить домики' })
    expect(currentOffers(page)).toEqual(page)
  })

  it('shows the revised rates and preserves the existing booking form', () => {
    const form = { blockType: 'booking' as const, title: 'Бронирование', yclientsUrl: 'https://n2463882.yclients.ru' }
    const page = currentOffers(saved('stays', [priceBlock('house-prices', ['10 000 ₽ / сутки', '15 000 ₽ / сутки']), form]))
    const html = displayPrices(page)
    for (const text of ['1–3 января', 'С 4 января', '15 000', '20 000', '2 суток']) expect(html).toContain(text)
    expect(html).not.toContain('10 000')
    expect(html).toMatch(/<a [^>]*href="\/stays#booking"[^>]*>Подобрать даты<\/a>/)
    expect(page.layout[1]).toMatchObject({ ...form, description: expect.stringContaining('звонка') })
  })

  it('keeps base price, guest charges and extension fees separate from January rates', () => {
    const old = priceBlock('prices', ['3 500–10 000 ₽', '13 500 ₽', '15 000 ₽', '3 000–5 000 ₽'])
    const page = currentOffers(saved('banya', [old]))
    expect(page.layout.map(row => row.anchor)).toEqual(['prices', 'bath-january'])
    const html = displayPrices(page)
    for (const text of ['3 500 ₽', 'До 6', '500 ₽/час', '1 500 ₽', '2 500 ₽/час', '14 400 ₽',
      'бесплатно', '3 500 ₽/час', '5 000 ₽', '1 000 ₽/час', '30 000 ₽', '25 000 ₽']) expect(html).toContain(text)
    expect(html).not.toMatch(/10 500|13 500|Баня, чан и беседка<\/h3>/)
    expect(currentOffers(page)).toEqual(page)
  })

  it('leaves new seed pages and custom pricing alone', () => {
    const edited = saved('banya', [priceBlock('prices', ['9 000 ₽'])])
    expect(currentOffers(edited)).toEqual(edited)
    for (const entry of content.pages) {
      const page = entry as unknown as Page
      expect(currentOffers(page)).toEqual(page)
    }
  })
})
