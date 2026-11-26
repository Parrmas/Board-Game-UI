import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import { getSwaggerUrl, joinApiUrl, normalizeApiUrl } from './url'

describe('apiRequest', () => {
  afterEach(async () => { vi.unstubAllGlobals(); const { setAccessToken } = await import('./client'); setAccessToken(null) })

  it('includes credentials and unwraps the success envelope', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { total: 4 } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest<{ total: number }>('/stats/overall')).resolves.toEqual({ total: 4 })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/stats/overall'), expect.objectContaining({ credentials: 'include' }))
  })

  it('normalizes the API base, joins paths without duplicate slashes, and derives Swagger', () => {
    const baseUrl = normalizeApiUrl(' https://example.test/api//// ')
    expect(baseUrl).toBe('https://example.test/api')
    expect(joinApiUrl(baseUrl, '///games/list')).toBe('https://example.test/api/games/list')
    expect(getSwaggerUrl(baseUrl)).toBe('https://example.test/docs/')
  })

  it('uses a normalized URL when requesting an endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: null }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/stats/overall')
    expect(fetchMock).toHaveBeenCalledWith(expect.not.stringContaining('//stats/'), expect.anything())
  })

  it('uses the API message for error responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, message: 'No games found' }), { status: 404 })))

    await expect(apiRequest('/games/get/1')).rejects.toMatchObject({ name: 'ApiError', message: 'No games found', status: 404 })
  })

  it('shares one refresh across simultaneous 401s and retries each request with the new token', async () => {
    const calls: Array<{ url: string; authorization?: string }> = []
    let refreshes = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const authorization = new Headers(init?.headers).get('Authorization') ?? undefined
      calls.push({ url, authorization })
      if (url.endsWith('/auth/refresh-token')) {
        refreshes += 1
        await new Promise((resolve) => setTimeout(resolve, 0))
        return new Response(JSON.stringify({ success: true, data: { token: 'fresh' } }), { status: 200 })
      }
      if (authorization !== 'Bearer fresh') return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
      return new Response(JSON.stringify({ success: true, data: url.endsWith('/a') ? 'A' : 'B' }), { status: 200 })
    }))

    const { setAccessToken } = await import('./client')
    setAccessToken('stale')
    await expect(Promise.all([apiRequest('/a'), apiRequest('/b')])).resolves.toEqual(['A', 'B'])
    expect(refreshes).toBe(1)
    expect(calls.filter((call) => call.authorization === 'Bearer fresh')).toHaveLength(2)
  })

  it('does not loop when refresh is rate limited and clears the in-memory token', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Too many requests' }), { status: 429 }))
    vi.stubGlobal('fetch', fetchMock)
    const { apiRequest, getAccessToken, setAccessToken } = await import('./client')
    setAccessToken('stale')

    await expect(apiRequest('/private')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(getAccessToken()).toBeNull()
  })

  it('refreshes a 401 from the protected current-user endpoint', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { token: 'fresh' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { savedGameIds: [] } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const { apiRequest, setAccessToken } = await import('./client')
    setAccessToken('stale')

    await expect(apiRequest('/auth/user')).resolves.toEqual({ savedGameIds: [] })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('does not refresh after a 401 when the request sent no token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)
    const { apiRequest, setAccessToken } = await import('./client')
    setAccessToken(null)

    await expect(apiRequest('/private')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reuses an already refreshed token for a later concurrent 401', async () => {
    const calls: Array<{ url: string; authorization: string | null }> = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const authorization = new Headers(init?.headers).get('Authorization')
      calls.push({ url, authorization })
      if (url.endsWith('/auth/refresh-token')) return new Response(JSON.stringify({ success: true, data: { token: 'fresh' } }), { status: 200 })
      if (url.endsWith('/slow') && authorization === 'Bearer stale') await new Promise((resolve) => setTimeout(resolve, 20))
      if (authorization !== 'Bearer fresh') return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
      return new Response(JSON.stringify({ success: true, data: url.endsWith('/slow') ? 'slow' : 'fast' }), { status: 200 })
    }))
    const { apiRequest, setAccessToken } = await import('./client')
    setAccessToken('stale')

    await expect(Promise.all([apiRequest('/fast'), apiRequest('/slow')])).resolves.toEqual(['fast', 'slow'])
    expect(calls.filter((call) => call.url.endsWith('/auth/refresh-token'))).toHaveLength(1)
    expect(calls.filter((call) => call.url.endsWith('/slow')).map((call) => call.authorization)).toEqual(['Bearer stale', 'Bearer fresh'])
  })

  it('keeps an existing token when refresh returns a server error', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Unavailable' }), { status: 500 }))
    vi.stubGlobal('fetch', fetchMock)
    const { apiRequest, getAccessToken, setAccessToken } = await import('./client')
    setAccessToken('held')

    await expect(apiRequest('/private')).rejects.toMatchObject({ status: 401 })
    expect(getAccessToken()).toBe('held')
  })
})
