import type { Page, PricingBlock } from '@/payload-types'
import content from '@/seed/content.json'

type Block = Page['layout'][number]

// Existing Timeweb installations keep their CMS pages across deploys.
// Apply only the known previous offers, without reseeding media or overwriting editor changes.
const template = <T extends Block['blockType']>(anchor: string, type: T) => {
  for (const page of content.pages) {
    for (const row of page.layout) {
      if (row.anchor === anchor && row.blockType === type) {
        return row as unknown as Extract<Block, { blockType: T }>
      }
    }
  }
  throw new Error(`Missing service content: ${anchor}`)
}

function oldPrices(block: PricingBlock, expected: string[]) {
  const values = block.items?.map(item => item.price.replace(/[^0-9]/g, ''))
  return values?.length === expected.length && values.every((price, index) => price === expected[index])
}

export function currentOffers(page: Page): Page {
  if (!['home', 'stays', 'banya'].includes(page.slug) || !page.layout?.length) return page
  const layout = page.layout.flatMap((block): Block[] => {
    if (block.blockType === 'stays' && (block.anchor === 'home-stays' || block.anchor === 'stays')) {
      const items = block.items
      if (items?.length !== 2 || items[0].capacity !== 6 || items[1].capacity !== 4) return [block]
      const next = template(block.anchor, 'stays')
      return [{
        ...block,
        title: next.title,
        description: next.description,
        items: items.map(item => ({ ...item, capacity: 2, bedrooms: 1 })),
      }]
    }
    if (block.blockType === 'siteHero' && block.anchor === 'stay-hero' && block.description?.startsWith('Два дома на 4 и 6 гостей')) {
      const next = template(block.anchor, 'siteHero')
      return [{ ...block, description: next.description, buttons: next.buttons }]
    }
    if (block.blockType === 'splitContent') {
      if (block.anchor === 'banya' && block.description?.includes('есть пакет с беседкой и мангалом')) {
        return [{ ...block, description: template('banya', 'splitContent').description }]
      }
      if (block.anchor === 'home-terrace' && block.buttons?.[0]?.label === 'Сравнить домики →') {
        return [{ ...block, buttons: template('home-terrace', 'splitContent').buttons }]
      }
    }
    if (block.blockType === 'booking' && page.slug === 'stays' && !block.description) {
      const stays = content.pages.find(entry => entry.slug === 'stays')
      const booking = stays?.layout.find(entry => entry.blockType === 'booking')
      return [{ ...block, description: booking?.description }]
    }
    if (block.blockType === 'pricing') {
      if (block.anchor === 'house-prices' && oldPrices(block, ['10000', '15000'])) {
        return [{ ...block, ...template(block.anchor, 'pricing') }]
      }
      if (block.anchor === 'prices' && oldPrices(block, ['350010000', '13500', '15000', '30005000'])) {
        const updated = { ...block, ...template(block.anchor, 'pricing') }
        return page.layout.some(row => row.anchor === 'bath-january')
          ? [updated]
          : [updated, template('bath-january', 'pricing')]
      }
    }
    return [block]
  })
  const meta = page.meta
  const oldBathDescription = page.slug === 'banya' && meta?.description?.includes('Новогодний прайс')
  return { ...page, layout, meta: oldBathDescription ? { ...meta, description: null } : meta }
}
