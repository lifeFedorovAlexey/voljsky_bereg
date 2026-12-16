import type { StaticImageData } from 'next/image'

import volgaPier from '@/assets/editorial/volga-pier.webp'
import summerTerrace from '@/assets/editorial/summer-terrace.webp'
import sauna from '@/assets/editorial/sauna.webp'

// The CMS originals remain available in the media library.
const photosByFilename = new Map<string, StaticImageData>([
  ['volga-piers-editorial.webp', volgaPier],
  ['summer-deck-editorial.webp', summerTerrace],
  ['sauna-benches-editorial.webp', sauna],
])

export function getEditorialPhoto(filename?: string | null): StaticImageData | undefined {
  if (!filename) return undefined

  return photosByFilename.get(filename.replace(/-\d+(?=\.webp$)/, ''))
}
