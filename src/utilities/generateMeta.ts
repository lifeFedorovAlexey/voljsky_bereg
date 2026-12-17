import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getContentURL, getServerSideURL } from './getURL'

const pageDefaults = new Map([
  ['home', {
    title: 'Домики и баня на Волге в Тверской области',
    description: 'Отдых в Иенево на берегу Волги. Два домика для двоих с дополнительным местом для третьего гостя, баня с горячим чаном и беседка с мангалом. Цены и бронирование.',
  }],
  ['stays', {
    title: 'Аренда домиков на Волге для двоих',
    description: 'В каждом из двух домиков в Иенево одна спальня на двоих. Для третьего гостя есть раскладушка. Проживание от двух суток, фотографии и подбор дат.',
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
    description: 'Баня в Иенево на берегу Волги от трёх часов. При аренде бани с горячим чаном мангальная зона бесплатна. Цены на баню, продление и аренду беседки.',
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
  const canonical = getContentURL(collection, doc.slug)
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
