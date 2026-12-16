import type { Page } from '@/payload-types'
import { getImageURL } from '@/utilities/generateMeta'
import { getServerSideURL } from '@/utilities/getURL'

export function SiteStructuredData({ page }: { page: Page }) {
  const url = new URL('/', getServerSideURL()).href
  const name = 'Иенево. Берег'
  const businessId = `${url}#lodging`
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name,
        url,
        inLanguage: 'ru-RU',
        publisher: { '@id': businessId },
      },
      {
        '@type': 'LodgingBusiness',
        '@id': businessId,
        name,
        url,
        image: getImageURL(page.meta?.image),
        sameAs: 'https://vk.ru/ienevo_bereg',
        address: {
          '@type': 'PostalAddress',
          addressCountry: 'RU',
          addressRegion: 'Тверская область',
          addressLocality: 'Иенево',
        },
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
