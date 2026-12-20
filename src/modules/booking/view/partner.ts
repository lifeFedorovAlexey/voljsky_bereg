import type { Read } from './availability'

// Server read adapter. Only paths constructed by inspectLive() are accepted.
export const partner: Read = async <T>(path: string) => {
  const key = process.env.YCLIENTS_PARTNER_TOKEN
  if (
    !key ||
    key === process.env.YCLIENTS_USER_TOKEN ||
    key === process.env.YCLIENTS_APP_TOKEN ||
    !/^\/api\/v1\/(company|bookform|book_staff|book_services|book_dates|book_times)\//.test(path)
  )
    throw Error()
  const response = await fetch('https://partner-api.yclients.ru' + path, {
    headers: { Accept: 'application/vnd.yclients.v2+json', Authorization: 'Bearer ' + key },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw Error()
  const body = await response.json()
  if (body.success !== true || !body.data) throw Error()
  return body.data as T
}
