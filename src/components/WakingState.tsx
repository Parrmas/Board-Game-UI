import { useEffect, useState } from 'react'
import { DieLoader } from './DieLoader'
import styles from './WakingState.module.css'

type WakingStateProps = { isPending: boolean }

export function WakingState({ isPending }: WakingStateProps) {
  return isPending ? <PendingWakingState /> : null
}

function PendingWakingState() {
  const [isWaking, setIsWaking] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setIsWaking(true), 3000)
    return () => window.clearTimeout(timer)
  }, [])

  if (!isWaking) return null
  return <p className={styles.message}><DieLoader label="Waking the library" /></p>
}
