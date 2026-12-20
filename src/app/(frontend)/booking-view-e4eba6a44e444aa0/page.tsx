import type { Metadata } from 'next'
import { LiveReview } from '@/modules/booking/view/LiveReview'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Иенево. Берег · Просмотр доступности',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}
export default function BookingView() {
  return <LiveReview />
}
