import { NavLink, Outlet } from 'react-router-dom'
import logo from '../assets/logo.png'
import { getSwaggerUrl } from '../api/url'
import styles from './AppShell.module.css'

const navigation = [
  { to: '/games', label: 'Browse' },
  { to: '/stats', label: 'Stats' },
  { to: '/developers', label: 'For developers' },
  { to: '/sign-in', label: 'Sign in' },
]

const docsUrl = getSwaggerUrl(import.meta.env.VITE_API_URL || 'http://localhost:5000/api')

export function AppShell() {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand} aria-label="The Border home">
            <img src={logo} alt="The Border" />
          </NavLink>
          <nav className={styles.nav} aria-label="Main navigation">
            {navigation.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => `${styles.navLink}${isActive ? ` ${styles.active}` : ''}`}>{item.label}</NavLink>)}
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
