import { BACKEND_URL } from './lib/siteLinks.js'

function authHeaders() {
  try {
    const token = localStorage.getItem('quantgem_auth_token')
    if (!token) return {}
    return { Authorization: `Bearer ${token}` }
  } catch {
    return {}
  }
}

async function getJson(path, params = {}) {
  const url = new URL(path, BACKEND_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5182'))
  for (const [k, v] of Object.entries(params)) {
    if (v != null && String(v).trim() !== '') url.searchParams.set(k, String(v))
  }
  const resp = await fetch(url.toString(), {
    headers: { ...authHeaders() },
    credentials: 'include',
    cache: 'no-store',
  })
  const json = await resp.json().catch(() => ({}))
  if (!resp.ok) {
    const err = new Error(json?.message || json?.error || `HTTP ${resp.status}`)
    err.status = resp.status
    err.body = json
    throw err
  }
  return json
}

export function fetchCatalog() {
  return getJson('/api/findb/catalog')
}

export function fetchTableRows(tableId, params) {
  return getJson(`/api/findb/tables/${encodeURIComponent(tableId)}/rows`, params)
}

export function fetchTableExport(tableId, params) {
  return getJson(`/api/findb/tables/${encodeURIComponent(tableId)}/export`, params)
}
