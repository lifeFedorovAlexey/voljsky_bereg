import localFont from 'next/font/local'

export const display = localFont({
  src: './fonts/Literata.woff2',
  variable: '--font-literata',
  display: 'swap',
  weight: '200 900',
})

export const body = localFont({
  src: './fonts/GolosText.woff2',
  variable: '--font-golos',
  display: 'swap',
  weight: '400 900',
})
