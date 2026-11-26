import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/client'
import { AuthContext } from './authContext'
import { SignInPage } from './SignInPage'

function renderSignIn(signUp = vi.fn().mockResolvedValue(undefined)) {
  return render(<AuthContext.Provider value={{ user: null, ready: true, signIn: vi.fn(), signUp, signOut: vi.fn() }}><MemoryRouter><SignInPage /></MemoryRouter></AuthContext.Provider>)
}

function submitValidRegistration() {
  fireEvent.click(screen.getByRole('button', { name: 'Create account', pressed: false }))
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'reader@example.com' } })
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'long-enough' } })
  fireEvent.change(screen.getByLabelText(/^Username/), { target: { value: 'reader' } })
  fireEvent.change(screen.getByLabelText(/^First name/), { target: { value: 'Ada' } })
  fireEvent.change(screen.getByLabelText(/^Last name/), { target: { value: 'Lovelace' } })
  fireEvent.submit(document.querySelector('form')!)
}

describe('SignInPage registration validation', () => {
  afterEach(cleanup)

  it('shows specific inline registration errors and connects them to their inputs', async () => {
    renderSignIn()
    fireEvent.click(screen.getByRole('button', { name: 'Create account', pressed: false }))
    fireEvent.submit(document.querySelector('form')!)

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-describedby', 'auth-email-error')
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^First name/)).toHaveAttribute('aria-describedby', 'auth-firstName-error')
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument()
  })

  it('maps API validation prefixes to plain inline field messages', async () => {
    const signUp = vi.fn().mockRejectedValue(new ApiError('email: Invalid email; password: Too small: expected string to have >=8 characters', 400))
    renderSignIn(signUp)
    fireEvent.click(screen.getByRole('button', { name: 'Create account', pressed: false }))
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'valid@example.com' } })
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'long-enough' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'reader' } })
    fireEvent.change(screen.getByLabelText(/^First name/), { target: { value: 'Ada' } })
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Lovelace' } })
    fireEvent.submit(document.querySelector('form')!)

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('aria-describedby', 'auth-password-error')
    expect(screen.queryByText(/Too small/)).not.toBeInTheDocument()
  })

  it.each([
    ['Email is already registered', 'This email is already registered.', 'auth-email-error'],
    ['Username is already taken', 'This username is already taken.', 'auth-username-error'],
  ])('maps the duplicate message "%s" to its field', async (message, friendlyMessage, describedBy) => {
    const signUp = vi.fn().mockRejectedValue(new ApiError(message, 400))
    renderSignIn(signUp)
    submitValidRegistration()

    expect(await screen.findByText(friendlyMessage)).toBeInTheDocument()
    const fieldName = describedBy === 'auth-email-error' ? /^Email/ : /^Username/
    expect(screen.getByLabelText(fieldName)).toHaveAttribute('aria-describedby', describedBy)
  })

  it('shows an unrecognized API 400 message in plain language', async () => {
    const message = 'This account cannot be created right now.'
    const signUp = vi.fn().mockRejectedValue(new ApiError(message, 400))
    renderSignIn(signUp)
    submitValidRegistration()

    expect(await screen.findByText(message)).toBeInTheDocument()
  })
})
