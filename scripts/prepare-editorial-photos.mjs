import sharp from 'sharp'
import path from 'node:path'
import fs from 'node:fs/promises'

const root = path.resolve('photo-source')
const destination = path.join(root, 'site/curated')
const work = path.resolve('output/editorial-review')
const photos = [
  { key: 'winter-cover', file: '1000007443.jpg', crop: [17, 336, 924, 615], width: 924, taper: -.073, shift: .027, light: .035, saturate: .88 },
  { key: 'winter-terrace', file: '1000007445.jpg', crop: [34, 280, 893, 750], width: 890, taper: -.115, shift: .012, light: .032, saturate: .86 },
  { key: 'stay-bedroom', file: '1000007414-2.jpg', crop: [28, 236, 903, 830], width: 900, taper: -.037, shift: -.012, light: .040, saturate: .87, warm: .001 },
  { key: 'stay-window', file: '1000007407-2.jpg', crop: [40, 185, 876, 920], width: 830, taper: -.06, shift: .003, light: .035, saturate: .84, warm: -.003 },
  { key: 'stay-kitchen', file: '1000007403.jpg', crop: [36, 300, 885, 790], width: 840, taper: -.07, shift: .017, light: .033, saturate: .83, warm: -.006 },
  { key: 'sauna-benches', file: '1000007426.jpg', crop: [15, 275, 559, 730], width: 559, taper: -.04, shift: -.005, light: .06, saturate: .81, warm: -.022 },
  { key: 'bath-tub', file: 'site/1000007439-2.jpg', crop: [23, 85, 906, 1110], width: 870, taper: -.034, shift: -.016, light: .023, saturate: .88 },
  { key: 'winter-grill', file: '1000007393.jpg', crop: [100, 245, 729, 820], width: 720, rotate: 1.5, taper: -.05, shift: -.008, light: .034, saturate: .90 },
  { key: 'summer-deck', file: '1000007417.jpg', crop: [23, 260, 914, 795], width: 900, taper: -.08, shift: .010, light: .016, saturate: .79 },
  { key: 'volga-piers', file: '1000007396.jpg', crop: [35, 270, 890, 605], width: 880, rotate: 1.75, light: .025, saturate: .83 },
  { key: 'winter-arrival', file: '1000007447.jpg', crop: [32, 190, 896, 700], width: 840, taper: -.02, shift: -.025, light: .042, saturate: .87 },
]

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
const byte = value => clamp(Math.round(value), 0, 255)

function sample(pixels, width, height, x, y, channel) {
  x = clamp(x, 0, width - 1.00001)
  y = clamp(y, 0, height - 1.00001)
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const dx = x - xi
  const dy = y - yi
  const i = (yi * width + xi) * 3 + channel
  const stride = width * 3
  const top = pixels[i] * (1 - dx) + pixels[i + 3] * dx
  const bottom = pixels[i + stride] * (1 - dx) + pixels[i + stride + 3] * dx
  return top * (1 - dy) + bottom * dy
}

async function prepare(photo) {
  const input = path.join(root, photo.file)
  const { data, info } = await sharp(input).autoOrient().toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const [left, top, cropWidth, cropHeight] = photo.crop
  if (left < 0 || top < 0 || left + cropWidth > info.width || top + cropHeight > info.height) {
    throw Error(photo.file + ' crop exceeds the actual dimensions ' + info.width + 'x' + info.height)
  }
  const width = photo.width
  const height = Math.round(width * cropHeight / cropWidth)
  const result = Buffer.alloc(width * height * 3)
  const theta = -(photo.rotate || 0) * Math.PI / 180
  const sin = Math.sin(theta)
  const cos = Math.cos(theta)
  const color = photo.warm ?? 0
  for (let y = 0; y < height; y++) {
    const dy = ((y + 0.5) / height - 0.5) * cropHeight
    for (let x = 0; x < width; x++) {
      const dx = ((x + 0.5) / width - 0.5) * cropWidth
      const sx = left + cropWidth / 2 + (dx * cos - dy * sin) * (1 + (photo.taper || 0) * dy / cropHeight) + (photo.shift || 0) * dy
      const sy = top + cropHeight / 2 + dx * sin + dy * cos
      const r = sample(data, info.width, info.height, sx, sy, 0)
      const g = sample(data, info.width, info.height, sx, sy, 1)
      const b = sample(data, info.width, info.height, sx, sy, 2)
      const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
      const lift = photo.light * 4 * luminance * (1 - luminance) * 255
      const high = Math.max(0, (luminance - 0.68) / 0.32)
      const saturation = photo.saturate * (1 - 0.18 * high)
      const base = luminance * 255
      const delta = color * 255 * (0.52 + 0.48 * luminance)
      const i = (y * width + x) * 3
      result[i] = byte(base + (r - base) * saturation + lift + delta - 1.5 * high)
      result[i + 1] = byte(base + (g - base) * saturation + lift + 0.9 * high)
      result[i + 2] = byte(base + (b - base) * saturation + lift - delta + 1.8 * high)
    }
  }
  const output = path.join(destination, photo.key + '-editorial.webp')
  const infoOut = await sharp(result, { raw: { width, height, channels: 3 } })
    .webp({ quality: 83, effort: 6, smartSubsample: true }).toFile(output)
  return { file: path.basename(output), source: photo.file, crop: photo.crop, tiltDegrees: photo.rotate || 0,
    verticalCorrection: Boolean(photo.taper || photo.shift), width, height, bytes: infoOut.size }
}

async function main() {
  await fs.mkdir(work, { recursive: true })
  const entries = []
  for (const photo of photos) entries.push(await prepare(photo))
  await fs.writeFile(path.join(work, 'photo-geometry.json'), JSON.stringify(entries, null, 2) + '\n')
  console.table(entries.map(item => ({ file: item.file, source: item.source, dimensions: item.width + '×' + item.height, bytes: item.bytes })))
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
