export const retiredSalesSlug = 'plots'

export function isRetiredSalesPath(href: string) {
  const [pathname] = href.split(/[?#]/, 1)
  return pathname.replace(/\/+$/, '') === `/${retiredSalesSlug}`
}
