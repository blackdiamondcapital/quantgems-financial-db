import { BACKEND_URL, SITE_URL } from './siteLinks.js'

export function buildOAuthStartUrl(provider = 'google') {
  const key = String(provider || 'google').toLowerCase() === 'facebook' ? 'facebook' : 'google'
  const siteOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? String(window.location.origin).replace(/\/$/, '')
      : SITE_URL

  const path = `/api/auth/${key}`
  const url = BACKEND_URL
    ? new URL(`${BACKEND_URL}${path}`)
    : new URL(path, typeof window !== 'undefined' ? window.location.origin : SITE_URL)

  if (siteOrigin) url.searchParams.set('redirect', siteOrigin)
  return url.toString()
}
