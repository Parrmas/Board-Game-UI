import { GameCard } from '../components/GameCard'
import styles from './StylesPage.module.css'

const swatches: [string, string, string][] = [
  ['Paper', 'var(--paper)', '#F9F3E6'], ['Card', 'var(--card)', '#FFFBF4'], ['Ink', 'var(--ink)', '#1C2B4B'],
  ['Soft ink', 'var(--soft-ink)', '#5E6679'], ['Rule', 'var(--rule)', '#D8C9B0'], ['Signal red', 'var(--signal-red)', '#B3302B'],
]

export function StylesPage() {
  return (
    <div className={styles.page}>
      <header className={styles.intro}><p className={styles.kicker}>The Border / Style reference</p><h1>A library with room to play.</h1><p>Warm paper, clear type, and the quiet structure of a well-kept collection.</p></header>
      <section className={styles.section} aria-labelledby="colors-title"><h2 id="colors-title">Colour</h2><div className={styles.swatches}>{swatches.map(([name, token, value]) => <div className={styles.swatch} key={name}><span style={{ backgroundColor: token }} /><strong>{name}</strong><code>{value}</code></div>)}</div></section>
      <section className={styles.section} aria-labelledby="type-title"><h2 id="type-title">Type</h2><div className={styles.typeSamples}><p className={styles.display}>The games stay with us.</p><p className={styles.body}>A clear, comfortable voice for browsing the collection and finding what to play next.</p><p className={styles.label}>PLAYERS&nbsp;&nbsp; 2–4&nbsp;&nbsp;&nbsp; PLAYING TIME&nbsp;&nbsp; 45 MIN</p></div></section>
      <section className={styles.section} aria-labelledby="controls-title"><h2 id="controls-title">Buttons and chips</h2><div className={styles.controls}><button className={styles.primary}>Browse games</button><button className={styles.secondary}>Learn about the API</button><span className={styles.chip}>2–4 players</span><span className={`${styles.chip} ${styles.selected}`}>Under 60 min</span></div></section>
      <section className={styles.section} aria-labelledby="card-title"><h2 id="card-title">Game card / missing image</h2><div className={styles.card}><GameCard game={{ bgg_id: 0, name: 'A Feast for Odin' }} /></div></section>
    </div>
  )
}
