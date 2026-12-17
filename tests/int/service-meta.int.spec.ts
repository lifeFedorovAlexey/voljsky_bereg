import { describe, expect, it } from 'vitest'

import { generateMeta } from '@/utilities/generateMeta'

describe('Ienevo service previews', () => {
  it('uses the current capacity in search and social previews', async () => {
    for (const slug of ['home', 'stays']) {
      const meta = await generateMeta({ doc: { slug } })
      expect(meta.description).toContain('двоих')
      expect(meta.description).toContain('третьего гостя')
      expect(meta.openGraph?.description).toBe(meta.description)
      expect(meta.openGraph?.title).toBe(meta.title)
      expect(JSON.stringify(meta)).not.toMatch(/4 (и|или) 6|две спальни/)
    }
  })

  it('keeps an editor’s own description and the canonical bath URL', async () => {
    const doc = { slug: 'banya', meta: { description: 'Аренда парной' } }
    const meta = await generateMeta({ doc })
    expect(meta.description).toBe(doc.meta.description)
    expect(meta.alternates?.canonical).toMatch(/\/banya$/)
    expect((await generateMeta({ doc: { slug: 'banya' } })).description).toContain('мангальная зона бесплатна')
  })
})
