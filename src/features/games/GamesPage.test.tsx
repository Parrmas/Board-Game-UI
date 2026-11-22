import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { getFilterOptions, getGameCount, getGames, getReferences, searchReferences } from '../../api/games'
import type { Game, GameListResponse } from '../../api/games'
import { GamesPage } from './GamesPage'

vi.mock('../../api/games', () => ({ getGames: vi.fn(), getGameCount: vi.fn(), getFilterOptions: vi.fn(), getReferences: vi.fn(), searchReferences: vi.fn() }))

const sampleGame: Game = {
  bgg_id: 13,
  name: 'Catan',
  image_url: null,
  min_players: 3,
  max_players: 4,
  playing_time: 90,
  year_published: 1995,
}

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

function BackButton() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => navigate(-1)}>Go back</button>
}

function renderPage(search = '', entries?: string[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={entries ?? [`/games${search}`]} initialIndex={entries ? entries.length - 1 : undefined}>
        <LocationProbe />
        <BackButton />
        <Routes><Route path="/games" element={<GamesPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('GamesPage', () => {
  beforeEach(() => {
    vi.mocked(getGames).mockResolvedValue({ data: [sampleGame] })
    vi.mocked(getReferences).mockResolvedValue({ data: [] })
    vi.mocked(searchReferences).mockImplementation(async (_kind, name) => ({ data: name === 'coop'
      ? [{ bgg_id: 31, name: 'Coop' }, { bgg_id: 32, name: 'Cooperative games' }]
      : [{ bgg_id: 31, name: 'Chess' }] }))
    vi.mocked(getFilterOptions).mockResolvedValue({ players: { min: 1, max: 10 }, playtime: { min: 1, max: 240 }, rating: { min: 1, max: 10 }, complexity: { min: 1, max: 5 } })
    vi.mocked(getGameCount).mockResolvedValue({ total: 50 })
  })
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView') })

  it('restores the search field and page from the URL', async () => {
    renderPage('?page=2&name=Azul')

    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('Azul')
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(getGames).toHaveBeenCalledWith({ page: 2, name: 'Azul', limit: 24, filters: {} })
  })

  it('syncs trimmed search through a debounced replace, clears it, and caps input length', async () => {
    vi.useFakeTimers()
    vi.mocked(getGameCount).mockResolvedValue({ total: 120 })
    renderPage('?page=4&name=Old', ['/games?prior=1', '/games?page=4&name=Old'])
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const input = screen.getByRole('searchbox', { name: 'Search by name' })
    expect(input).toHaveAttribute('maxLength', '100')
    await act(async () => { vi.advanceTimersByTime(300) })
    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=4&name=Old')

    fireEvent.change(input, { target: { value: '  Azul  ' } })
    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=4&name=Old')
    await act(async () => { vi.advanceTimersByTime(299) })
    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=4&name=Old')
    await act(async () => { vi.advanceTimersByTime(1) })
    expect(screen.getByTestId('location-search')).toHaveTextContent('?name=Azul')
    expect(input).toHaveValue('  Azul  ')
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    await act(async () => { vi.advanceTimersByTime(300) })
    expect(screen.getByTestId('location-search')).toBeEmptyDOMElement()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    expect(screen.getByTestId('location-search')).toHaveTextContent('?prior=1')
  })

  it('preserves spaces typed across debounce pauses and sends the trimmed name to the API', async () => {
    vi.useFakeTimers()
    renderPage()
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const input = screen.getByRole('searchbox', { name: 'Search by name' })

    fireEvent.change(input, { target: { value: '7 ' } })
    expect(input).toHaveValue('7 ')
    await act(async () => { vi.advanceTimersByTime(300); await Promise.resolve(); await Promise.resolve() })
    expect(input).toHaveValue('7 ')
    expect(getGames).toHaveBeenLastCalledWith({ page: 1, name: '7', limit: 24, filters: {} })

    fireEvent.change(input, { target: { value: '7 wonders' } })
    await act(async () => { vi.advanceTimersByTime(300); await Promise.resolve(); await Promise.resolve() })
    expect(input).toHaveValue('7 wonders')
    expect(getGames).toHaveBeenLastCalledWith({ page: 1, name: '7 wonders', limit: 24, filters: {} })
  })

  it('shows numbered pagination based on count and requests the next page', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 3' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await waitFor(() => expect(getGames).toHaveBeenLastCalledWith({ page: 2, name: '', limit: 24, filters: {} }))
    expect(screen.getByTestId('location-search')).toHaveTextContent('?page=2')
  })

  it('renders a compact page range with ellipses and scrolls results when the page changes', async () => {
    vi.mocked(getGameCount).mockResolvedValue({ total: 2400 })
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    renderPage('?page=50')

    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 49' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 50' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Page 51' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 100' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Page 20' })).not.toBeInTheDocument()
    expect(screen.getAllByText('…')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await waitFor(() => expect(getGames).toHaveBeenLastCalledWith({ page: 51, name: '', limit: 24, filters: {} }))
    expect(scrollIntoView).toHaveBeenCalled()
  })

  it('replace-navigates an out-of-range query page to the last page', async () => {
    renderPage('?page=99', ['/games?from=home', '/games?page=99'])

    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('?page=3'))
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    expect(screen.getByTestId('location-search')).toHaveTextContent('?from=home')
  })

  it('announces the result count politely', async () => {
    renderPage()

    const resultCount = await screen.findByText('50 games in the library')
    expect(resultCount).toHaveAttribute('aria-live', 'polite')
  })

  it('keeps prior page results visible while the next page loads', async () => {
    let resolveNext!: (result: GameListResponse) => void
    vi.mocked(getGames).mockImplementation(({ page }) => page === 1
      ? Promise.resolve({ data: [sampleGame] })
      : new Promise((resolve) => { resolveNext = resolve }))
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByRole('heading', { name: 'Catan' })).toBeInTheDocument()
    await act(async () => { resolveNext({ data: [{ ...sampleGame, bgg_id: 14, name: 'Carcassonne' }] }) })
    expect(await screen.findByRole('heading', { name: 'Carcassonne' })).toBeInTheDocument()
  })

  it('uses matching-count copy when a filter is active', async () => {
    renderPage('?min_rating=7')
    expect(await screen.findByText('50 games match')).toBeInTheDocument()
  })

  it('shows an empty state when there are no matching games', async () => {
    vi.mocked(getGames).mockResolvedValue({ data: [] })
    vi.mocked(getGameCount).mockResolvedValue({ total: 0 })
    renderPage()

    expect(await screen.findByText('No games found')).toBeInTheDocument()
  })

  it('applies the latest drawer draft, including an uncommitted number input, then closes', async () => {
    renderPage('?page=3')
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    const drawer = screen.getAllByRole('complementary', { name: 'Game filters' }).at(-1)!
    await within(drawer).findByText('Players', { selector: 'legend' })
    fireEvent.change(within(drawer).getByLabelText('Number of players'), { target: { value: '4' } })
    const rating = within(drawer).getByRole('textbox', { name: 'Rating minimum' })
    fireEvent.focus(rating)
    fireEvent.change(rating, { target: { value: '7.2' } })
    fireEvent.click(within(drawer).getByRole('button', { name: 'Show 50 games' }))

    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('?min_players=4&max_players=4&min_rating=7.2'))
    expect(screen.getAllByRole('complementary', { name: 'Game filters' })).toHaveLength(1)
    expect(screen.getByTestId('location-search').textContent).not.toContain('page=')
  })

  it.each(['close button', 'Escape'])('discards drawer edits when closed with %s', async (closeMethod) => {
    renderPage('?min_rating=5')
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    const drawer = screen.getAllByRole('complementary', { name: 'Game filters' }).at(-1)!
    await within(drawer).findByText('Players', { selector: 'legend' })
    fireEvent.change(within(drawer).getByLabelText('Number of players'), { target: { value: '6' } })
    if (closeMethod === 'close button') fireEvent.click(within(drawer).getByRole('button', { name: 'Close filters' }))
    else fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByTestId('location-search')).toHaveTextContent('?min_rating=5')
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    const reopenedDrawer = screen.getAllByRole('complementary', { name: 'Game filters' }).at(-1)!
    await within(reopenedDrawer).findByText('Players', { selector: 'legend' })
    expect(within(reopenedDrawer).getByLabelText('Number of players')).toHaveValue(null)
  })

  it('selects a typeahead option with keyboard and adds its id to the URL', async () => {
    renderPage()
    const input = screen.getByRole('combobox', { name: 'Search categories' })
    fireEvent.change(input, { target: { value: 'Chess' } })
    const option = await screen.findByRole('option', { name: 'Chess' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input).toHaveAttribute('aria-activedescendant', option.id)
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('categories=31'))
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-expanded', 'false')
  })

  it('Escape closes only an open combobox list inside the drawer', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    const drawer = screen.getAllByRole('complementary', { name: 'Game filters' }).at(-1)!
    const input = within(drawer).getByRole('combobox', { name: 'Search categories' })
    const user = userEvent.setup()
    await user.click(input)
    await user.keyboard('coop')
    await screen.findByRole('option', { name: 'Cooperative games' })
    await user.keyboard('{Escape}')
    expect(within(drawer).getByRole('heading', { name: 'Filters' })).toBeInTheDocument()
    expect(within(drawer).queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveValue('coop')
  })

  it('moves through typeahead options with keyboard and selects the active option', async () => {
    vi.mocked(getReferences).mockResolvedValue({ data: [{ bgg_id: 32, name: 'Cooperative games' }] })
    renderPage()
    const input = screen.getByRole('combobox', { name: 'Search categories' })
    const user = userEvent.setup()
    await user.click(input)
    await user.keyboard('coop')
    const options = await screen.findAllByRole('option')
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('categories=32'))
    expect(await screen.findByRole('button', { name: /Category: Cooperative games/ })).toBeInTheDocument()
  })

  it('shows a retry action after a request fails', async () => {
    vi.mocked(getGames).mockRejectedValueOnce(new Error('Offline'))
    renderPage()

    expect(await screen.findByText('The library could not load.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Catan' })).toBeInTheDocument()
  })
})
