const BASE = import.meta.env.VITE_API_BASE

export function getToken() {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem('token')
}

export async function api(path: string, opts: RequestInit = {}) {
  const headers = new Headers(opts.headers)
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${BASE}${path}`, { ...opts, headers })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try { const j = await res.json(); msg = j.message || msg } catch {}
    throw new Error(msg)
  }
  const txt = await res.text()
  return txt ? JSON.parse(txt) : null
}
