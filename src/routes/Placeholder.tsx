import styles from './Placeholder.module.css'

type PlaceholderProps = { title: string; description?: string }

export function Placeholder({ title, description = 'This part of the library is taking shape.' }: PlaceholderProps) {
  return <section className={styles.page}><h1>{title}</h1><p>{description}</p></section>
}
