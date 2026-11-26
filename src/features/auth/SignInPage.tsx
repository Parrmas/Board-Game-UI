import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { useAuth } from './authContext'
import styles from './AuthPages.module.css'

type Field = 'email' | 'password' | 'username' | 'firstName' | 'lastName'
type Fields = Record<Field, string>
type FieldErrors = Partial<Record<Field, string>>
const emptyFields: Fields = { email: '', password: '', username: '', firstName: '', lastName: '' }

function validateRegistration(fields: Fields): FieldErrors {
  const errors: FieldErrors = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.email = 'Enter a valid email address.'
  if (fields.password.length < 8) errors.password = 'Password must be at least 8 characters.'
  if (fields.username.trim().length < 3) errors.username = 'Username must be at least 3 characters.'
  else if (fields.username.trim().length > 30) errors.username = 'Username must be 30 characters or fewer.'
  if (!fields.firstName.trim()) errors.firstName = 'Enter your first name.'
  if (!fields.lastName.trim()) errors.lastName = 'Enter your last name.'
  return errors
}

function errorsFromApi(message: string): FieldErrors {
  const errors: FieldErrors = {}
  const friendly: Record<Field, string> = {
    email: 'Enter a valid email address.',
    password: 'Password must be at least 8 characters.',
    username: 'Username must be 3 to 30 characters.',
    firstName: 'Enter your first name.',
    lastName: 'Enter your last name.',
  }
  for (const segment of message.split(';')) {
    if (/email is already registered/i.test(segment)) {
      errors.email = 'This email is already registered.'
      continue
    }
    if (/username is already taken/i.test(segment)) {
      errors.username = 'This username is already taken.'
      continue
    }
    const field = (segment.match(/^\s*(email|password|username|firstName|lastName):/i)?.[1] ?? '') as Field
    if (field && field in friendly) errors[field] = friendly[field]
  }
  return errors
}

export function SignInPage() {
  const { signIn, signUp, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'sign-in' | 'register'>('sign-in')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)
  const [fields, setFields] = useState<Fields>(emptyFields)
  const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo
  const destination = typeof returnTo === 'string' && returnTo.startsWith('/') ? returnTo : '/shelf'
  useEffect(() => { if (user) navigate(destination, { replace: true }) }, [destination, navigate, user])
  if (user) return null

  function update(field: Field, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setServerError('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setErrors({})
    setServerError('')
    if (mode === 'register') {
      const validation = validateRegistration(fields)
      if (Object.keys(validation).length) { setErrors(validation); return }
    }
    setBusy(true)
    try {
      if (mode === 'register') await signUp(fields)
      else await signIn(fields.email, fields.password)
      navigate(destination, { replace: true })
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 400) {
        const apiErrors = errorsFromApi(cause.message)
        if (Object.keys(apiErrors).length) setErrors(apiErrors)
        else setServerError(cause.message)
      } else setServerError(cause instanceof ApiError ? cause.message : 'We could not sign you in. Try again.')
    } finally { setBusy(false) }
  }

  const field = (name: Field, label: string, props: { type?: string; autoComplete?: string; required?: boolean } = {}) => <label htmlFor={`auth-${name}`}>
    {label}<input id={`auth-${name}`} type={props.type ?? 'text'} autoComplete={props.autoComplete} value={fields[name]} onChange={(event) => update(name, event.target.value)} required={props.required} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `auth-${name}-error` : undefined} />
    {errors[name] && <span id={`auth-${name}-error`} className={styles.fieldError}>{errors[name]}</span>}
  </label>

  return <section className={styles.page} aria-labelledby="auth-title"><h1 id="auth-title">Your games, gathered.</h1><p className={styles.intro}>Sign in to keep a shelf of games you want to play.</p><div className={styles.form}>
    <div className={styles.switch}><button type="button" aria-pressed={mode === 'sign-in'} onClick={() => { setMode('sign-in'); setErrors({}); setServerError('') }}>Sign in</button><button type="button" aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setErrors({}); setServerError('') }}>Create account</button></div>
    <form className={styles.fields} onSubmit={(event) => void submit(event)} noValidate>
      {mode === 'register' && <>{field('username', 'Username', { autoComplete: 'username', required: true })}{field('firstName', 'First name', { autoComplete: 'given-name', required: true })}{field('lastName', 'Last name', { autoComplete: 'family-name', required: true })}</>}
      {field('email', 'Email', { type: 'email', autoComplete: 'email', required: true })}
      {field('password', 'Password', { type: 'password', autoComplete: mode === 'register' ? 'new-password' : 'current-password', required: true })}
      {serverError && <p className={styles.error} role="alert">{serverError}</p>}
      <button className={styles.submit} type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</button>
    </form>
  </div></section>
}
