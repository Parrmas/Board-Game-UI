import { apiRequest, setAccessToken } from './client'
import type { GameDetail } from './games'

export type AuthUser = { id: string; email: string; username: string; firstName: string; lastName: string; role: 'user' | 'admin'; savedGameIds: number[] }
export type RegisterInput = { email: string; password: string; username: string; firstName: string; lastName: string }

export async function login(email: string, password: string) {
  const result = await apiRequest<{ token: string }>('/auth/get-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  setAccessToken(result.token)
  return result
}

export async function register(input: RegisterInput) {
  return apiRequest<{ message?: string }>('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
}

export const getCurrentUser = () => apiRequest<AuthUser>('/auth/user')
export const getProfileGames = () => apiRequest<GameDetail[]>('/auth/profile-games')
export const saveProfileGame = (id: number) => apiRequest<GameDetail[]>(`/auth/profile-games/${id}`, { method: 'POST' })
export const removeProfileGame = (id: number) => apiRequest<GameDetail[]>(`/auth/profile-games/${id}`, { method: 'DELETE' })

export async function logout() {
  try { await apiRequest('/auth/invalidate-token', { method: 'POST' }) } finally { setAccessToken(null) }
}
