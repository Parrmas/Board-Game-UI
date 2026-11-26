import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../../api/auth'
import type { GameDetail } from '../../api/games'
import { setAccessToken } from '../../api/client'
import { AuthContext } from './authContext'
import { authUserQueryKey } from './authKeys'
import { useSavedGame } from './useSavedGame'

const { saveProfileGame, removeProfileGame } = vi.hoisted(() => ({ saveProfileGame: vi.fn(), removeProfileGame: vi.fn() }))
vi.mock('../../api/auth', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../api/auth')>()), saveProfileGame, removeProfileGame }))

const user: AuthUser = { id: 'u1', email: 'a@example.test', username: 'Ada', firstName: 'Ada', lastName: 'Lovelace', role: 'user', savedGameIds: [] }
const savedGame = { bgg_id: 13, name: 'Catan' } as GameDetail

function AuthFromCache({ children }: { children: React.ReactNode }) {
  const { data } = useQuery<AuthUser | null>({ queryKey: authUserQueryKey, queryFn: async () => null, enabled: false })
  return <AuthContext.Provider value={{ user: data ?? null, ready: true, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} }}>{children}</AuthContext.Provider>
}

function Harness() {
  const saved = useSavedGame(13)
  return <><button type="button" onClick={saved.toggle}>{saved.saved ? 'Saved' : 'Save'}</button><span>{saved.saved ? 'on' : 'off'}</span>{saved.error && <p role="status" aria-live="polite">{saved.error}</p>}</>
}

function renderHook() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  queryClient.setQueryData(authUserQueryKey, user)
  return { queryClient, ...render(<QueryClientProvider client={queryClient}><AuthFromCache><MemoryRouter><Harness /></MemoryRouter></AuthFromCache></QueryClientProvider>) }
}

describe('useSavedGame', () => {
  afterEach(() => { cleanup(); vi.resetAllMocks(); setAccessToken(null) })

  it('updates the saved id optimistically and reconciles with the mutation response', async () => {
    let finish!: (games: GameDetail[]) => void
    setAccessToken('current')
    saveProfileGame.mockImplementation(() => new Promise((resolve) => { finish = resolve }))
    const { queryClient } = renderHook()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByText('on')).toBeInTheDocument())
    expect(queryClient.getQueryData<AuthUser>(authUserQueryKey)?.savedGameIds).toEqual([13])
    finish([savedGame])
    await waitFor(() => expect(queryClient.getQueryData<AuthUser>(authUserQueryKey)?.savedGameIds).toEqual([13]))
    expect(queryClient.getQueryData(['profileGames'])).toEqual([savedGame])
  })

  it('rolls back the optimistic saved id and reports a polite status on failure', async () => {
    saveProfileGame.mockRejectedValue(new Error('network failure'))
    setAccessToken('current')
    const { queryClient } = renderHook()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Could not update your shelf.')
    expect(screen.getByText('off')).toBeInTheDocument()
    expect(queryClient.getQueryData<AuthUser>(authUserQueryKey)?.savedGameIds).toEqual([])
  })
})
