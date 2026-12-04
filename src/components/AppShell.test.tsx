import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthContext } from '../features/auth/authContext'
import { AppShell } from './AppShell'

function renderShell(value: React.ContextType<typeof AuthContext>, path = '/') {
  return render(<AuthContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Routes><Route element={<AppShell />}><Route path="*" element={<p>Page</p>} /></Route></Routes></MemoryRouter></AuthContext.Provider>)
}

describe('AppShell auth navigation', () => {
  afterEach(cleanup)

  it('holds the auth slot until session restoration is ready', () => {
    renderShell({ user: null, ready: false, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} })

    expect(screen.getByRole('link', { name: 'Browse' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My shelf' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('keeps a long username available as a title for its truncated mobile link', () => {
    const username = 'boardgamecollectorusername123456'
    renderShell({ user: { id: 'u1', email: 'user@example.test', username, firstName: 'Game', lastName: 'Fan', role: 'user', savedGameIds: [] }, ready: true, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} })

    expect(screen.getByRole('link', { name: username })).toHaveAttribute('title', username)
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it.each([
    ['/', 'Home'],
    ['/games', 'Browse games'],
    ['/games/13', 'Game details'],
    ['/stats', 'Library stats'],
    ['/developers', 'For developers'],
    ['/sign-in', 'Sign in'],
    ['/shelf', 'My shelf'],
    ['/_styles', 'Style reference'],
    ['/missing', 'Page not found'],
  ])('sets the document title for %s', async (path, title) => {
    renderShell({ user: null, ready: false, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} }, path)

    await waitFor(() => expect(document.title).toBe(`${title} — The Border`))
  })
})
