import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import { getContentURL } from './getURL'
import { retiredSalesSlug } from './retiredSalesPage'

const excludedPages = new Set([retiredSalesSlug, 'about', 'territory', 'search', 'posts'])

function sitemapFor(collection: 'pages' | 'posts') {
  const tag = `${collection}-sitemap`
  return unstable_cache(
    async () => {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection,
        overrideAccess: false,
        draft: false,
        depth: 0,
        pagination: false,
        where: { _status: { equals: 'published' } },
        select: { slug: true, updatedAt: true },
      })
      return docs
        .filter(({ slug }) => slug && (collection === 'posts' || !excludedPages.has(slug)))
        .map(({ slug, updatedAt }) => ({ loc: getContentURL(collection, slug), lastmod: updatedAt }))
    },
    [tag],
    { tags: [tag] },
  )
}

export const getPageLinks = sitemapFor('pages')
export const getPostLinks = sitemapFor('posts')
