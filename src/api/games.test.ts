import { afterEach, describe, expect, it, vi } from 'vitest'
import { getGame, getGameCount, getGames } from './games'

describe('game endpoints', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('requests a paginated game list and omits a blank name', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { data: [] } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getGames({ page: 2, name: '  ', limit: 24 })).resolves.toEqual({ data: [] })
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/games/list?limit=24&page=2')
  })

  it('requests a game by BGG id', async () => {
    const game = { bgg_id: 13, name: 'Catan' }
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { data: [game] } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getGame(13)).resolves.toEqual({ data: [game] })
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/games/get/13')
  })

  it('encodes a name for list and count requests', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { data: [] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { total: 7 } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await getGames({ page: 1, name: 'Forest Shuffle', limit: 24 })
    await expect(getGameCount(' Forest Shuffle ')).resolves.toEqual({ total: 7 })
    expect(fetchMock.mock.calls[0]?.[0]).toContain('name=Forest+Shuffle')
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/games/count?name=Forest+Shuffle')
  })

  it('requests the full count when the name is blank', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { total: 42 } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getGameCount('  ')).resolves.toEqual({ total: 42 })
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/games/count')
    expect(fetchMock.mock.calls[0]?.[0]).not.toContain('?')
  })
})
