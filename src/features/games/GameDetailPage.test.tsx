import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { GameDetail } from '../../api/games'
import { getGame } from '../../api/games'
import { GameDetailPage } from './GameDetailPage'
import { AuthContext } from '../auth/authContext'

vi.mock('../../api/games', () => ({ getGame: vi.fn() }))

const game: GameDetail = {
  bgg_id: 13, name: 'Catan', description: 'Trade and build.', image_url: null, thumbnail_url: null,
  min_players: 3, max_players: 4, playing_time: 90, min_playtime: 60, max_playtime: 120,
  min_age: 10, year_published: 1995, average_rating: 7.2, complexity_weight: 2.3,
  categories: [{ bgg_id: 1, name: 'Economic' }], mechanics: [{ bgg_id: 2, name: 'Trading' }],
  designers: [{ bgg_id: 3, name: 'Klaus Teuber' }], publishers: [{ bgg_id: 4, name: 'Kosmos' }],
}

function LocationProbe() { const location = useLocation(); return <output data-testid="location">{location.pathname}{location.search}{location.state ? JSON.stringify(location.state) : ''}</output> }
function renderPage(path = '/games/13', state?: unknown, saved = false) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const user = { id: 'u1', email: 'user@example.test', username: 'Reader', firstName: 'Read', lastName: 'Er', role: 'user' as const, savedGameIds: saved ? [13] : [] }
  return render(<QueryClientProvider client={queryClient}><AuthContext.Provider value={{ user: saved ? user : null, ready: true, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} }}><MemoryRouter initialEntries={[{ pathname: path, state }]}><LocationProbe /><Routes><Route path="/games/:id" element={<GameDetailPage />} /><Route path="/games" element={<p>Browse results</p>} /><Route path="/sign-in" element={<p>Sign in</p>} /></Routes></MemoryRouter></AuthContext.Provider></QueryClientProvider>)
}

describe('GameDetailPage', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('loads a game and renders quick look fields, description, fallback art and linked filters', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByText('Catan', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Trade and build.')).toBeInTheDocument()
    expect(screen.getByText('3–4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Economic' })).toHaveAttribute('href', '/games?categories=1')
    expect(screen.getByRole('link', { name: 'Trading' })).toHaveAttribute('href', '/games?mechanics=2')
    expect(screen.getByRole('link', { name: 'Klaus Teuber' })).toHaveAttribute('href', '/games?designers=3')
    expect(screen.getByRole('link', { name: 'Kosmos' })).toHaveAttribute('href', '/games?publishers=4')
    expect(getGame).toHaveBeenCalledWith(13)
  })

  it('returns to the previous browse URL and sends signed-out saves to sign-in', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage('/games/13', { returnTo: '/games?page=3&min_rating=7' })
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Back to browse' })).toHaveAttribute('href', '/games?page=3&min_rating=7')
    expect(screen.getByRole('button', { name: 'Save to shelf' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Save to shelf' }))
    expect(screen.getByTestId('location')).toHaveTextContent('returnTo')
  })

  it('returns to /games when the detail route has no Browse location state', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Back to browse' })).toHaveAttribute('href', '/games')
  })

  it('keeps the detail save accessible name stable when the visible label changes', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage('/games/13', undefined, true)
    const save = await screen.findByRole('button', { name: 'Save to shelf' })
    expect(save).toHaveAttribute('aria-pressed', 'true')
    expect(save).toHaveTextContent('Saved to shelf')
  })

  it('shows the game name fallback when the box-art image fails to load', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [{ ...game, image_url: 'https://example.test/catan.jpg' }] })
    renderPage()
    expect(await screen.findByRole('img', { name: 'Catan box art' })).toBeInTheDocument()
    fireEvent.error(screen.getByRole('img', { name: 'Catan box art' }))
    expect(screen.getByText('Catan', { selector: 'span' })).toBeInTheDocument()
  })

  it('shows a not-found state for an empty API result', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [] })
    renderPage('/games/999')
    expect(await screen.findByText('Game not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse all games' })).toHaveAttribute('href', '/games')
  })
})
