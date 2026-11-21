const DEFAULT_API_URL = 'http://localhost:5000/api'

export function normalizeApiUrl(value?: string): string {
  return (value?.trim() || DEFAULT_API_URL).replace(/\/+$/, '')
}

export function joinApiUrl(baseUrl: string, path: string): string {
  return `${normalizeApiUrl(baseUrl)}/${path.replace(/^\/+/, '')}`
}

export function getSwaggerUrl(apiUrl: string): string {
  return `${normalizeApiUrl(apiUrl).replace(/\/api$/i, '')}/docs/`
}
