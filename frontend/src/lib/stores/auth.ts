import { writable, derived } from 'svelte/store'
import { jwtDecode } from 'jwt-decode'

type Role = 'CLIENT' | 'PROVIDER'
interface Claims { sub: string; role: Role; iat?: number; exp?: number }

const tokenInit = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null
export const token = writable<string | null>(tokenInit)
export const claims = derived(token, ($t) => {
  if (!$t) return null
  try { return jwtDecode<Claims>($t) } catch { return null }
})
export const isAuth = derived(token, ($t) => !!$t)
export const role = derived(claims, ($c) => $c?.role ?? null)

export function login(t: string) { token.set(t); if (typeof localStorage !== 'undefined') localStorage.setItem('token', t) }
export function logout() { token.set(null); if (typeof localStorage !== 'undefined') localStorage.removeItem('token') }
