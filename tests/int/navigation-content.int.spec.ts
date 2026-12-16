import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HeaderNav } from '@/Header/Nav'
import type { Header } from '@/payload-types'
import content from '@/seed/content.json'

describe('public content navigation', () => {
  it('lists stays, activities, the bath, and contacts in both menus', () => {
    expect(content.header.navItems.map(({ link }) => link.label)).toEqual([
      'Размещение',
      'Отдых',
      'Баня',
      'Контакты',
    ])

    expect(content.footer.navItems.map(({ link }) => link.label)).toEqual([
      'Размещение',
      'Отдых',
      'Баня',
      'Контакты',
    ])
  })

  it('omits a saved sales link from both navigation menus', () => {
    const data: Header = {
      id: 1,
      navItems: [
        { link: { type: 'custom', label: 'Купить дом', url: '/plots/?old=1#genplan' } },
        { link: { type: 'custom', label: 'Размещение', url: '/stays' } },
      ],
    }
    const markup = renderToStaticMarkup(createElement(HeaderNav, { data }))

    expect(markup).not.toContain('/plots')
    expect(markup.match(/href="\/stays"/g)).toHaveLength(2)
    expect(markup.match(/href="\/contacts#booking"/g)).toHaveLength(2)
  })

  it('links to the bath and the mapped arrival point without linking a shared terrace to a house', () => {
    const activities = content.pages.find((page) => page.slug === 'activities')
    const hero = activities?.layout.find((block) => block.anchor === 'activities-hero')
    const waterside = activities?.layout.find((block) => block.anchor === 'water-activities')
    const contacts = content.pages.find((page) => page.slug === 'contacts')

    expect(hero?.buttons).toEqual([expect.objectContaining({ url: '/banya' })])
    expect(waterside && 'items' in waterside ? waterside.items : undefined).toEqual([
      expect.objectContaining({ title: 'Причал на Волге', url: '/contacts#location' }),
      expect.objectContaining({ title: 'Летняя терраса с шезлонгами', url: null }),
    ])
    expect(contacts?.layout).toContainEqual(expect.objectContaining({ anchor: 'location', blockType: 'locationMap' }))
  })
})
