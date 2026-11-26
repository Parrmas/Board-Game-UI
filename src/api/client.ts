import { joinApiUrl, normalizeApiUrl } from './url'

export type ApiSuccess<T> = { success: true; data: T }
export type ApiFailure = { success: false; message: string }
export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL)
let accessToken: string | null = null
let refreshInFlight: Promise<string | null> | null = null

export const getAccessToken = () => accessToken
export const setAccessToken = (token: string | null) => { accessToken = token }
function clearAccessToken() {
  accessToken = null
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:expired'))
}

async function readResponse<T>(response: Response): Promise<T> {
  let payload: ApiEnvelope<T> | undefined
  try { payload = await response.json() as ApiEnvelope<T> } catch {
    if (response.ok) throw new ApiError('The API returned an invalid response.', response.status)
  }
  if (!response.ok || !payload || payload.success === false) {
    throw new ApiError(payload && !payload.success ? payload.message : response.statusText || 'The request failed.', response.status)
  }
  return payload.data
}

export async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(joinApiUrl(API_URL, '/auth/refresh-token'), { method: 'POST', credentials: 'include', headers: { Accept: 'application/json' } })
        if (!response.ok) {
          if ([401, 403, 429].includes(response.status)) clearAccessToken()
          return null
        }
        const data = await readResponse<{ token: string }>(response)
        accessToken = data.token
        return data.token
      } catch { return null }
      finally { refreshInFlight = null }
    })()
  }
  return refreshInFlight
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const request = (token: string | null) => fetch(joinApiUrl(API_URL, path), {
    ...init,
    credentials: 'include',
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  })
  const sentToken = accessToken
  let response = await request(sentToken)
  const tokenEndpoint = ['/auth/refresh-token', '/auth/get-token', '/auth/register'].includes(path)
  if (response.status === 401 && !tokenEndpoint) {
    if (accessToken !== sentToken) {
      if (accessToken) response = await request(accessToken)
    } else if (sentToken) {
      const token = await refreshAccessToken()
      if (token) response = await request(token)
    }
  }
  return readResponse<T>(response)
}
