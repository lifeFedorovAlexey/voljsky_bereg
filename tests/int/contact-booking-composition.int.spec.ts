import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { ContactBookingRenderer } from '@/modules/page-builder/renderers'

describe('contact + unavailable booking composition', () => {
  it('renders one compact service surface for the shared phone action', () => {
    const markup = renderToStaticMarkup(
      React.createElement(ContactBookingRenderer, {
        booking: {
          blockType: 'booking',
          fallbackText: 'Онлайн-запись подключается. Позвоните нам — поможем подобрать даты.',
          yclientsUrl: '',
        },
        contact: {
          address: 'Иенево, берег Волги',
          blockType: 'contacts',
          description: 'Позвоните — ответим на вопросы о территории и поможем спланировать поездку.',
          phone: '+7 (930) 165-13-29',
          title: 'Связаться с нами',
        },
      }),
    )

    expect(markup.match(/<section/g)).toHaveLength(1)
    expect(markup).toContain('vb-contact-service')
    expect(markup).toContain('href="tel:+79301651329">+7 (930) 165-13-29</a>')
    expect(markup).toContain('Онлайн-запись подключается')
  })
})

describe('arrival page composition', () => {
  it('renders the contact introduction and original map target together once', () => {
    const html = renderToStaticMarkup(React.createElement(RenderBlocks, {
      blocks: [
        { anchor: 'contacts', blockType: 'siteHero', title: 'Как добраться', description: 'Иенево, Тверская область' },
        { anchor: 'location', blockType: 'locationMap', title: 'Иенево на карте', latitude: 56.818252, longitude: 36.005132, address: 'Иенево, Тверская область' },
      ],
    }))

    expect(html).toContain('vb-arrival')
    expect(html.match(/id="location"/g)).toHaveLength(1)
    expect(html.match(/Иенево, Тверская область/g)).toHaveLength(1)
    expect(html).toContain('marker=56.818252%2C36.005132')
    expect(html).toContain('Открыть карту')
  })
})
