import config from '@payload-config'
import {
  getFileByPath,
  getPayload,
  type DataFromGlobalSlug,
  type RequiredDataFromCollectionSlug,
} from 'payload'
import { headers } from 'next/headers'
import path from 'node:path'

import content from '@/seed/content.json'
import { hasBrokenEncoding } from '@/utilities/hasBrokenEncoding'

type SeedValue = unknown

const curatedDirectory = 'photo-source/site/curated'
const editorialPhoto = (filename: string, alt: string) => ({
  filename: `${filename}-editorial.webp`,
  directory: curatedDirectory,
  alt,
})

const mediaSources: Record<string, { alt: string; filename: string; directory?: string }> = {
  sunsetCover: { alt: 'Закат над Волгой, причал и домик на берегу', filename: 'ienevo-sunset-hero.jpg' },
  winterCover: editorialPhoto('winter-cover', 'Деревянные фасады домиков и заснеженная терраса в Иенево'),
  winterTerrace: editorialPhoto('winter-terrace', 'Деревянная терраса, ограждение и ступени в снегу'),
  stayBedroom: editorialPhoto('stay-bedroom', 'Двуспальная кровать в спальне с деревянной отделкой'),
  stayWindow: editorialPhoto('stay-window', 'Стол и табуреты у большого окна в домике'),
  stayKitchen: editorialPhoto('stay-kitchen', 'Кухонная зона с варочной панелью, холодильником и микроволновкой'),
  saunaBenches: editorialPhoto('sauna-benches', 'Деревянные полки и подсветка внутри парной'),
  bathTub: editorialPhoto('bath-tub', 'Чан с деревянным бортом и металлическим дымоходом зимой'),
  winterGrill: editorialPhoto('winter-grill', 'Мангальная зона под навесом со скамьёй зимой'),
  summerDeck: editorialPhoto('summer-deck', 'Летняя терраса с шезлонгами перед домиком'),
  volgaPiers: editorialPhoto('volga-piers', 'Плавучие причалы и отражение дальнего берега в Волге'),
  winterArrival: editorialPhoto('winter-arrival', 'Въездная арка с вывеской Иенево. Берег зимой'),
  riverHero: { alt: 'Плавучий причал и открытая вода Волги у Иенево', filename: 'ienevo-river-pier.jpg' },
  winterHome: { alt: 'Деревянный дом с террасой и заснеженными ступенями', filename: 'home-winter-exterior.webp', directory: 'photo-source/site/curated' },
  winterGrounds: { alt: 'Дом и беседка на заснеженной территории', filename: 'winter-grounds.webp', directory: 'photo-source/site/curated' },
  winterEntry: { alt: 'Зимняя въездная арка с названием «Иенево. Берег»', filename: 'winter-entry.webp', directory: 'photo-source/site/curated' },
  summerPier: { alt: 'Летний вид причала и воды на Волге', filename: 'summer-pier.webp', directory: 'photo-source/site/curated' },
  banyaTub: { alt: 'Чан с деревянной окантовкой во дворе зимой', filename: 'winter-hot-tub.webp', directory: 'photo-source/site/curated' },
  banyaStove: { alt: 'Каменная печь и металлический дымоход в парной', filename: 'winter-heater.webp', directory: 'photo-source/site/curated' },
  banyaGazebo: { alt: 'Зимняя беседка с печью и деревянными лавками', filename: 'winter-gazebo.webp', directory: 'photo-source/site/curated' },
}

function resolveMedia(value: SeedValue, media: Record<string, number>): SeedValue {
  if (typeof value === 'string' && value.startsWith('@media:')) {
    return media[value.slice('@media:'.length)]
  }

  if (Array.isArray(value)) return value.map((item) => resolveMedia(item, media))

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveMedia(item, media)]),
    )
  }

  return value
}

export async function POST(request: Request): Promise<Response> {
  if (hasBrokenEncoding(JSON.stringify(content))) {
    return Response.json({ error: 'Стартовый контент повреждён: обнаружена неверная кодировка.' }, { status: 500 })
  }

  const allowedPageSlugs = new Set(['home', 'stays', 'banya', 'activities', 'contacts'])
  const requestedSlugs = new URL(request.url).searchParams.get('pages')
  const pageSlugs = requestedSlugs
    ? [...new Set(requestedSlugs.split(',').map((slug) => slug.trim()).filter(Boolean))]
    : null

  if (pageSlugs?.some((slug) => !allowedPageSlugs.has(slug))) {
    return Response.json({ error: 'В списке есть страница вне разрешённого тестового обновления.' }, { status: 400 })
  }

  const pagesToUpdate = pageSlugs
    ? content.pages.filter((page) => pageSlugs.includes(page.slug))
    : content.pages

  const payload = await getPayload({ config })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })
  const bootstrapSecret = process.env.BOOTSTRAP_SEED_SECRET
  const hasBootstrapAccess =
    Boolean(bootstrapSecret) &&
    requestHeaders.get('authorization') === `Bearer ${bootstrapSecret}`

  if (!user && !hasBootstrapAccess) {
    return Response.json({ error: 'Требуется вход в админку' }, { status: 401 })
  }

  const media: Record<string, number> = {}
  const referencedMedia = new Set(
    Array.from(JSON.stringify(pagesToUpdate).matchAll(/@media:([A-Za-z0-9]+)/g), match => match[1]),
  )
  if ([...referencedMedia].some(key => !Object.hasOwn(mediaSources, key))) {
    return Response.json({ error: 'Для страницы отсутствует источник изображения.' }, { status: 500 })
  }

  for (const [key, source] of Object.entries(mediaSources)) {
    if (!referencedMedia.has(key)) continue
    const extension = path.extname(source.filename)
    const sourceStem = path.basename(source.filename, extension).replace(/-\d+$/, '')
    const candidates = await payload.find({
      collection: 'media',
      limit: 100,
      where: { filename: { like: sourceStem } },
    })
    const existingDoc = candidates.docs.find((doc) => {
      const filename = String(doc.filename || '')
      const stem = path.basename(filename, path.extname(filename)).replace(/-\d+$/, '')
      return stem === sourceStem && path.extname(filename) === extension
    })

    const doc = existingDoc
      ? await payload.update({
          collection: 'media',
          id: existingDoc.id,
          data: { alt: source.alt },
        })
      : await payload.create({
          collection: 'media',
          data: { alt: source.alt },
          file: await getFileByPath(path.join(process.cwd(), source.directory || 'public', source.filename)),
        })

    media[key] = Number(doc.id)
  }

  for (const page of pagesToUpdate) {
    const existing = await payload.find({
      collection: 'pages',
      limit: 1,
      where: { slug: { equals: page.slug } },
    })

    const pageData = resolveMedia(page, media) as RequiredDataFromCollectionSlug<'pages'>

    if (existing.docs.length) {
      await payload.update({
        collection: 'pages',
        id: existing.docs[0].id,
        data: {
          ...pageData,
          _status: 'published',
        },
      })
    } else {
      await payload.create({
        collection: 'pages',
        data: {
          ...pageData,
          _status: 'published',
        },
      })
    }
  }

  await payload.updateGlobal({
    slug: 'header',
    data: content.header as DataFromGlobalSlug<'header'>,
  })
  await payload.updateGlobal({
    slug: 'footer',
    data: content.footer as DataFromGlobalSlug<'footer'>,
  })

  return Response.json({
    success: true,
    pages: pagesToUpdate.map((page) => page.slug),
    media: Object.keys(media).length,
  })
}
