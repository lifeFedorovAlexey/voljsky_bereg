import { cache } from 'react'
import type { Metadata } from 'next'
import { LiveReview } from '@/modules/booking/view/LiveReview'

export const dynamic = 'force-dynamic'
const title = 'Иенево. Берег · Просмотр доступности'
const description =
  'Посмотрите цены и свободное время для бани, бани с чаном и беседки на берегу Волги. Запись на этой странице отключена.'
const image = 'https://ienevo-bereg.ru/api/media/file/ienevo-sunset-hero-1200x630.jpg'
export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    type: 'website',
    siteName: 'Иенево. Берег',
    locale: 'ru_RU',
    title,
    description,
    url: 'https://ienevo-bereg.ru/booking-view-e4eba6a44e444aa0',
    images: [{ url: image, width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}
const requestTime = cache(() => Date.now())

export default function BookingView() {
  return <LiveReview serverNow={requestTime()} />
}
