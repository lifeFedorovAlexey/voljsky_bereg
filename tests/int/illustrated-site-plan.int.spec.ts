import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { IllustratedSitePlan } from '@/modules/booking-map/IllustratedSitePlan'

afterEach(cleanup)

describe('illustrated site plan', () => {
  it('opens objects, filters categories, and closes with Escape without suggesting invented availability', () => {
    render(React.createElement(IllustratedSitePlan))
    fireEvent.click(screen.getByRole('button', { name: 'Дом 01', exact: true }))
    expect(screen.getByRole('heading', { name: 'Дом 01' })).toBeTruthy()
    expect(screen.queryByText('Доступен для бронирования')).toBeNull()
    expect(screen.queryByRole('link', { name: /Забронировать/ })).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('heading', { name: 'Дом 01' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Причалы', exact: true }))
    expect(screen.queryByRole('button', { name: 'Дом 01', exact: true })).toBeNull()
    expect(screen.getByRole('button', { name: 'Тихий причал' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Вся территория' }))
    expect(screen.getByRole('button', { name: 'Дом 12' })).toBeTruthy()
  })

  it('keeps the territory boundary optional without showing the removed control panel', () => {
    render(React.createElement(IllustratedSitePlan))
    expect(screen.queryByRole('group', { name: 'Управление картой' })).toBeNull()
    const boundary = screen.getByRole('button', { name: 'Граница территории' })
    fireEvent.click(boundary)
    expect(boundary.getAttribute('aria-pressed')).toBe('true')
  })

  it('only uses explicitly matched CMS records and never books a reserved object', () => {
    const record = {
      id: 'site-plan-house-01',
      name: 'Береговой дом',
      coordinates: [[36, 56]],
      status: 'reserved',
      bookingUrl: 'https://n123.yclients.com',
    }
    const { rerender } = render(
      React.createElement(IllustratedSitePlan, { value: { objects: [record] } }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Дом 01', exact: true }))
    expect(screen.getByText('Забронирован')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Забронировать/ })).toBeNull()
    rerender(
      React.createElement(IllustratedSitePlan, {
        value: { objects: [{ ...record, status: 'available' }] },
      }),
    )
    expect(screen.getByRole('link', { name: /Забронировать/ }).getAttribute('href')).toBe(
      'https://n123.yclients.com/',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Дом 02', exact: true }))
    expect(screen.queryByRole('link', { name: /Забронировать/ })).toBeNull()
  })
})
