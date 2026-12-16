export type SitePlanCategory = 'houses' | 'piers' | 'club'
export type SitePlanPlace = {
  id: string
  name: string
  label: string
  category: SitePlanCategory
  x: number
  y: number
  description: string
}

// Image coordinates, in percent. These are conceptual placements, not cadastral geometry.
// CMS booking data is joined only by this explicit ID, never by array order or proximity.
export const sitePlanPlaces: SitePlanPlace[] = [
  ...[
    [31, 35.5],
    [38, 42],
    [45, 48.5],
    [52, 55],
    [58.2, 61.5],
    [64, 68],
    [31.8, 22],
    [39, 28],
    [45.7, 34],
    [52.5, 40],
    [59.5, 46],
    [67, 52],
  ].map(([x, y], index): SitePlanPlace => ({
    id: `site-plan-house-${String(index + 1).padStart(2, '0')}`,
    name: `Дом ${String(index + 1).padStart(2, '0')}`,
    label: String(index + 1).padStart(2, '0'),
    category: 'houses',
    x,
    y,
    description:
      index < 6
        ? 'Домик в первой линии у Волги. Тёплая архитектура, собственная терраса и зелень вокруг.'
        : 'Домик в глубине зелёной территории. Приватная терраса и прогулочная дорожка к реке.',
  })),
  ...[
    [20, 38.5],
    [34.5, 53.5],
    [48.5, 71],
  ].map(([x, y], index): SitePlanPlace => ({
    id: `site-plan-pier-${index + 1}`,
    name: ['Лодочный причал', 'Рыбацкий причал', 'Тихий причал'][index],
    label: ['Лодки', 'Рыбалка', 'У воды'][index],
    category: 'piers',
    x,
    y,
    description: [
      'Небольшой причал с лодкой для неспешных прогулок по Волге. Рядом — песчаный берег и дорожка к домикам.',
      'Тихое место для рыбалки: деревянный настил над водой, удочки и утро на реке. Без лодок у причала.',
      'Причал для спокойного отдыха у воды. Деревянные шезлонги, открытый вид на Волгу и время для себя.',
    ][index],
  })),
  {
    id: 'site-plan-club-pier',
    name: 'Причал яхт-клуба',
    label: 'Причал клуба',
    category: 'piers',
    x: 72,
    y: 85,
    description:
      'Большой причал с прямым выходом от террасы яхт-клуба в открытую Волгу. Парусные яхты швартуются у боковых понтонов.',
  },
  {
    id: 'site-plan-yacht-club',
    name: 'Яхт-клуб',
    label: 'Яхт-клуб',
    category: 'club',
    x: 78,
    y: 69,
    description:
      'Клубный дом с просторной террасой и собственным большим причалом, который выходит прямо в Волгу. Парусные яхты, открытая вода и прогулки вдоль берега.',
  },
]

export const sitePlanFilters = [
  { id: 'all', label: 'Вся территория' },
  { id: 'houses', label: 'Домики' },
  { id: 'piers', label: 'Причалы' },
  { id: 'club', label: 'Яхт-клуб' },
] as const
