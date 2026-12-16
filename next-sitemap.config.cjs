const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000'),
).origin

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE_URL,
  generateRobotsTxt: true,
  exclude: ['/posts-sitemap.xml', '/pages-sitemap.xml', '/*', '/posts/*'],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        disallow: ['/admin', '/next/', '/api/'],
        allow: '/api/media/file/',
      },
    ],
    additionalSitemaps: [`${SITE_URL}/pages-sitemap.xml`],
    transformRobotsTxt: async (_, text) =>
      text.replace(/# Host\nHost: [^\n]+\n\n/, '').replace(/^Sitemap: .*\/pages-sitemap\.xml\n?/m, ''),
  },
}
