import type { NextConfig } from 'next'

export const redirects: NextConfig['redirects'] = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header' as const,
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  return [
    {
      source: '/:path*',
      has: [{ type: 'host', value: 'www\\.ienevo-bereg\\.ru' }],
      destination: 'https://ienevo-bereg.ru/:path*',
      permanent: true,
    },
    { source: '/home', destination: '/', permanent: true },
    { source: '/about', destination: '/activities', permanent: true },
    { source: '/territory', destination: '/activities', permanent: true },
    internetExplorerRedirect,
  ]
}
