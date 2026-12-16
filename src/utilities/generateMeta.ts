import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'

const pageDefaults = new Map([
  ['home', {
    title: 'Домики и баня на Волге в Тверской области',
    description: 'Отдых в Иенево на берегу Волги. Выберите дом на 4 или 6 гостей, посмотрите фотографии, узнайте цены на баню и горячий чан и забронируйте даты.',
  }],
  ['stays', {
    title: 'Аренда домиков на Волге на 4 и 6 гостей',
    description: 'Сравните два дома в Иенево. У воды — две спальни, кухня и терраса. В тихом доме с видом на лес — спальня и каминная зона. Фотографии, цены и бронирование.',
  }],
  ['activities', {
    title: 'Чем заняться в Иенево на берегу Волги',
    description: 'Посмотрите фотографии причала на Волге и летней террасы с шезлонгами. Узнайте, как добраться до Иенево и где забронировать баню с горячим чаном.',
  }],
  ['contacts', {
    title: 'Как добраться до Иенево в Тверской области',
    description: 'Маршрут к домикам и бане «Иенево. Берег» в Тверской области. Точка на карте, координаты, фотография въезда и телефон для бронирования.',
  }],
  ['banya', {
    title: 'Баня и горячий чан на Волге',
    description: 'Баня в Иенево на берегу Волги. Посмотрите фотографии парной, горячего чана под открытым небом и беседки с мангалом, сравните цены и выберите время.',
  }],
])

export const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const path = image && typeof image === 'object' && (image.sizes?.og?.url || image.url)
  return new URL(path || '/ienevo-river-pier.jpg', getServerSideURL()).href
}

export const generateMeta = async (args: {
  doc: Partial<Page> | Partial<Post> | null
  collection?: 'pages' | 'posts'
}): Promise<Metadata> => {
  const { doc, collection = 'pages' } = args
  if (!doc?.slug) return {}

  const isPost = collection === 'posts'
  const defaults = isPost ? undefined : pageDefaults.get(doc.slug)
  const slug = encodeURIComponent(doc.slug)
  const path = isPost ? `/posts/${slug}` : slug === 'home' ? '/' : `/${slug}`
  const canonical = new URL(path, getServerSideURL()).href
  const description = doc.meta?.description?.trim() || defaults?.description
  const ogImage = getImageURL(doc.meta?.image)

  const pageTitle = doc.meta?.title?.trim() || defaults?.title || doc.title
  const brand = 'Иенево. Берег'
  const title = pageTitle
    ? pageTitle.includes(brand) ? pageTitle : `${pageTitle} | ${brand}`
    : brand

  return {
    alternates: { canonical },
    description,
    robots: doc._status === 'draft' ? { index: false, follow: false } : undefined,
    openGraph: mergeOpenGraph({
      description,
      images: [{ url: ogImage }],
      locale: 'ru_RU',
      title,
      url: canonical,
    }),
    title,
  }
}
