import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import { getSwaggerUrl, joinApiUrl, normalizeApiUrl } from './url'

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals())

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
})
