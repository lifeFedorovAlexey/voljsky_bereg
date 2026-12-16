import { getPostLinks } from '@/utilities/sitemap'
import { getServerSideSitemap } from 'next-sitemap'
import { redirect } from 'next/navigation'

export async function GET() {
  const posts = await getPostLinks()
  if (!posts.length) redirect('/pages-sitemap.xml')
  return getServerSideSitemap(posts)
}
