import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { GameDetail } from '../../api/games'
import { getGame } from '../../api/games'
import { GameDetailPage } from './GameDetailPage'

vi.mock('../../api/games', () => ({ getGame: vi.fn() }))

const game: GameDetail = {
  bgg_id: 13, name: 'Catan', description: 'Trade and build.', image_url: null, thumbnail_url: null,
  min_players: 3, max_players: 4, playing_time: 90, min_playtime: 60, max_playtime: 120,
  min_age: 10, year_published: 1995, average_rating: 7.2, complexity_weight: 2.3,
  categories: [{ bgg_id: 1, name: 'Economic' }], mechanics: [{ bgg_id: 2, name: 'Trading' }],
  designers: [{ bgg_id: 3, name: 'Klaus Teuber' }], publishers: [{ bgg_id: 4, name: 'Kosmos' }],
}

function LocationProbe() { const location = useLocation(); return <output data-testid="location">{location.pathname}{location.search}</output> }
function renderPage(path = '/games/13', state?: unknown) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[{ pathname: path, state }]}><LocationProbe /><Routes><Route path="/games/:id" element={<GameDetailPage />} /><Route path="/games" element={<p>Browse results</p>} /></Routes></MemoryRouter></QueryClientProvider>)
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

  it('returns to the previous browse URL and shows the save stub', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage('/games/13', { returnTo: '/games?page=3&min_rating=7' })
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Back to browse' })).toHaveAttribute('href', '/games?page=3&min_rating=7')
    fireEvent.click(screen.getByRole('button', { name: 'Save to shelf' }))
    const saveStatusText = await screen.findByText('Sign in to save')
    const saveStatus = saveStatusText.closest('[aria-live]')
    expect(saveStatus).not.toBeNull()
    expect(saveStatus).toHaveAttribute('aria-live', 'polite')
    expect(saveStatusText).toBeVisible()
  })

  it('returns to /games when the detail route has no Browse location state', async () => {
    vi.mocked(getGame).mockResolvedValue({ data: [game] })
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Back to browse' })).toHaveAttribute('href', '/games')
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
