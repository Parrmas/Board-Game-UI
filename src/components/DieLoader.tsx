import styles from './DieLoader.module.css'

type DieLoaderProps = { label?: string }

export function DieLoader({ label = 'Loading the library' }: DieLoaderProps) {
  return (
    <span className={styles.loader} role="status" aria-label={label}>
      <span className={styles.die} aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <span className={styles.label}>{label}</span>
    </span>
  )
}
