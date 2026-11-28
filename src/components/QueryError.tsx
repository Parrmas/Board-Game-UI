import styles from "./QueryError.module.css";

type QueryErrorProps = {
  message: string;
  onRetry: () => void | Promise<unknown>;
  isRetrying: boolean;
};

export function QueryError({ message, onRetry, isRetrying }: QueryErrorProps) {
  return (
    <div className={styles.error} role="status" aria-live="polite">
      <p>{message}</p>
      <button
        className={styles.retry}
        type="button"
        disabled={isRetrying}
        onClick={() => void onRetry()}
      >
        {isRetrying ? "Trying again…" : "Try again"}
      </button>
    </div>
  );
}
