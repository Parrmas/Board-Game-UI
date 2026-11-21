import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { GameCard } from './GameCard'

const game = {
  bgg_id: 13,
  name: 'Catan',
  min_players: 3,
  max_players: 4,
  playing_time: 90,
  year_published: 1995,
}

describe('GameCard', () => {
  afterEach(cleanup)

  it('links to the game and displays catalogue metadata', () => {
    render(<MemoryRouter><GameCard game={game} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: /Catan/ })).toHaveAttribute('href', '/games/13')
    expect(screen.getByText('3–4')).toBeInTheDocument()
    expect(screen.getByText('90 min')).toBeInTheDocument()
    expect(screen.getByText('1995')).toBeInTheDocument()
    expect(screen.getByText('3–4 players · 90 min · 1995')).toBeInTheDocument()
  })

  it('omits missing mobile stats and shows one player number when the range is equal', () => {
    render(<MemoryRouter><GameCard game={{ ...game, min_players: 2, max_players: 2, playing_time: null, year_published: null }} /></MemoryRouter>)

    expect(screen.getByText('2 players')).toBeInTheDocument()
  })

  it('uses the game name when art is absent or fails to load', () => {
    const { rerender } = render(<MemoryRouter><GameCard game={game} /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Catan' })).toBeInTheDocument()

    rerender(<MemoryRouter><GameCard game={{ ...game, image_url: 'broken.png' }} /></MemoryRouter>)
    fireEvent.error(screen.getByRole('img', { name: 'Catan box art' }))
    expect(screen.getByRole('heading', { name: 'Catan' })).toBeInTheDocument()
  })
})
