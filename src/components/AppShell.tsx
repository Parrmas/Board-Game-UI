import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import { getSwaggerUrl } from '../api/url'
import styles from './AppShell.module.css'
import { useAuth } from '../features/auth/authContext'

const navigation = [
  { to: '/games', label: 'Browse' },
  { to: '/stats', label: 'Stats' },
  { to: '/developers', label: 'For developers' },
]

const docsUrl = getSwaggerUrl(import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
const navLinkClass = (isActive: boolean) => `${styles.navLink}${isActive ? ` ${styles.active}` : ''}`

export function AppShell() {
  const { user, ready, signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand} aria-label="The Border home">
            <img src={logo} alt="The Border" />
          </NavLink>
          <nav className={styles.nav} aria-label="Main navigation">
            {navigation.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => navLinkClass(isActive)}>{item.label}</NavLink>)}
            {ready && (user ? <><NavLink to="/shelf" title={user.username} className={({ isActive }) => navLinkClass(isActive)}><span className={styles.userName}>{user.username}</span></NavLink><button className={styles.navButton} type="button" onClick={() => { navigate('/games'); void signOut() }}>Sign out</button></> : <><NavLink to="/shelf" className={({ isActive }) => navLinkClass(isActive)}>My shelf</NavLink><NavLink to="/sign-in" className={({ isActive }) => navLinkClass(isActive)}>Sign in</NavLink></>)}
          </nav>
        </div>
      </header>
      <main className={styles.main}><Outlet /></main>
      <footer className={styles.footer}>
        <div className={styles.checker} aria-hidden="true" />
        <div className={styles.footerInner}><span>A library for the games we play.</span><a href={docsUrl} target="_blank" rel="noreferrer">API documentation</a></div>
      </footer>
    </div>
  )
}
