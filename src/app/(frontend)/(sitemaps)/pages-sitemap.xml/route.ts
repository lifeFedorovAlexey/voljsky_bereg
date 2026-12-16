import { getPageLinks, getPostLinks } from '@/utilities/sitemap'
import { getServerSideSitemap } from 'next-sitemap'

export async function GET() {
  const [pages, posts] = await Promise.all([getPageLinks(), getPostLinks()])
  return getServerSideSitemap([...pages, ...posts])
}
