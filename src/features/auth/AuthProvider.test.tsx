import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAccessToken, setAccessToken } from '../../api/client'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './authContext'
import { useQueryClient } from '@tanstack/react-query'
import { AppShell } from '../../components/AppShell'
import { ShelfPage } from './ShelfPage'

function StateProbe() { const { user, ready } = useAuth(); return <p>{ready ? (user?.username ?? 'signed out') : 'restoring'}</p> }
function ActionProbe() { const { signIn, signOut } = useAuth(); return <><button onClick={() => void signIn('a@example.test', 'password')}>Sign in action</button><button onClick={() => void signOut()}>Sign out action</button></> }
function RefreshProbe() { const client = useQueryClient(); return <button onClick={() => void client.invalidateQueries({ queryKey: ['auth', 'user'] })}>Refresh user</button> }

function renderProvider() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><AuthProvider><StateProbe /></AuthProvider></QueryClientProvider>)
}

describe('AuthProvider session restore', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); setAccessToken(null) })

  it('restores the user from the refresh cookie and current-user endpoint', async () => {
    setAccessToken(null)
    vi.stubGlobal('fetch', vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST') return new Response(JSON.stringify({ success: true, data: { token: 'restored-token' } }), { status: 200 })
      return new Response(JSON.stringify({ success: true, data: { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [13] } }), { status: 200 })
    }))
    renderProvider()

    expect(await screen.findByText('Ada')).toBeInTheDocument()
    expect(getAccessToken()).toBe('restored-token')
  })

  it('falls back to signed-out when session refresh fails', async () => {
    setAccessToken(null)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, message: 'Unavailable' }), { status: 500 })))
    renderProvider()

    expect(await screen.findByText('signed out')).toBeInTheDocument()
  })

  it('removes cached shelf data when signing in and signing out', async () => {
    setAccessToken(null)
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh-token') || url.endsWith('/auth/get-token')) return new Response(JSON.stringify({ success: true, data: { token: 'access' } }), { status: 200 })
      if (url.endsWith('/auth/user')) return new Response(JSON.stringify({ success: true, data: { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [] } }), { status: 200 })
      return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 })
    }))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(['profileGames'], [{ bgg_id: 99 }])
    render(<QueryClientProvider client={client}><AuthProvider><ActionProbe /><StateProbe /></AuthProvider></QueryClientProvider>)
    await screen.findByText('Ada')

    fireEvent.click(screen.getByRole('button', { name: 'Sign in action' }))
    await waitFor(() => expect(client.getQueryState(['profileGames'])).toBeUndefined())
    client.setQueryData(['profileGames'], [{ bgg_id: 99 }])
    fireEvent.click(screen.getByRole('button', { name: 'Sign out action' }))
    await waitFor(() => expect(client.getQueryState(['profileGames'])).toBeUndefined())
  })

  it('keeps the current session after a server error loading the user', async () => {
    setAccessToken(null)
    let userCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh-token')) return new Response(JSON.stringify({ success: true, data: { token: 'access' } }), { status: 200 })
      if (url.endsWith('/auth/user') && ++userCalls > 1) return new Response(JSON.stringify({ success: false, message: 'Unavailable' }), { status: 500 })
      return new Response(JSON.stringify({ success: true, data: { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [] } }), { status: 200 })
    }))
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AuthProvider><StateProbe /><RefreshProbe /></AuthProvider></QueryClientProvider>)
    await screen.findByText('Ada')
    fireEvent.click(screen.getByRole('button', { name: 'Refresh user' }))

    await waitFor(() => expect(getAccessToken()).toBe('access'))
    expect(await screen.findByText('Ada')).toBeInTheDocument()
  })

  it('clears the session after a 401 user-query error', async () => {
    setAccessToken(null)
    let userCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh-token')) return new Response(JSON.stringify({ success: true, data: { token: 'access' } }), { status: 200 })
      if (url.endsWith('/auth/user') && ++userCalls > 1) return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
      return new Response(JSON.stringify({ success: true, data: { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [] } }), { status: 200 })
    }))
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AuthProvider><StateProbe /><RefreshProbe /></AuthProvider></QueryClientProvider>)
    await screen.findByText('Ada')
    fireEvent.click(screen.getByRole('button', { name: 'Refresh user' }))

    expect(await screen.findByText('signed out')).toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
  })

  it('navigates to Browse when signing out from the shelf', async () => {
    setAccessToken(null)
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh-token')) return new Response(JSON.stringify({ success: true, data: { token: 'access' } }), { status: 200 })
      if (url.endsWith('/auth/user')) return new Response(JSON.stringify({ success: true, data: { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [] } }), { status: 200 })
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 })
    }))
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={['/shelf']}><AuthProvider><Routes><Route element={<AppShell />}><Route path="/shelf" element={<ShelfPage />} /><Route path="/games" element={<p>Browse destination</p>} /></Route></Routes></AuthProvider></MemoryRouter></QueryClientProvider>)
    await screen.findByRole('button', { name: 'Sign out' })
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('Browse destination')).toBeInTheDocument()
  })
})
