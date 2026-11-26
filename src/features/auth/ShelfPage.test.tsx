import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthContext } from './authContext'
import { ShelfPage } from './ShelfPage'

function Destination() { const location = useLocation(); return <p>Sign in destination: {String((location.state as { returnTo?: string } | null)?.returnTo)}</p> }

describe('ShelfPage', () => {
  afterEach(cleanup)

  it('redirects a ready signed-out visitor to sign-in with the shelf return path', async () => {
    const client = new QueryClient()
    render(<QueryClientProvider client={client}><AuthContext.Provider value={{ user: null, ready: true, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} }}><MemoryRouter initialEntries={['/shelf']}><Routes><Route path="/shelf" element={<ShelfPage />} /><Route path="/sign-in" element={<Destination />} /></Routes></MemoryRouter></AuthContext.Provider></QueryClientProvider>)

    expect(await screen.findByText('Sign in destination: /shelf')).toBeInTheDocument()
  })
})
