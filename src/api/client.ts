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

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(joinApiUrl(API_URL, path), {
    ...init,
    credentials: 'include',
    headers: { Accept: 'application/json', ...init.headers },
  })

  let payload: ApiEnvelope<T> | undefined
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    if (response.ok) throw new ApiError('The API returned an invalid response.', response.status)
  }

  if (!response.ok || !payload || payload.success === false) {
    throw new ApiError(payload && !payload.success ? payload.message : response.statusText || 'The request failed.', response.status)
  }

  return payload.data
}

