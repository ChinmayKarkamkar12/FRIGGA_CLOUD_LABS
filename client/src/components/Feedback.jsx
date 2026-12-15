export function Loading({ label = 'Loading' }) {
  return (
    <p className="loading" role="status">
      {label}…
    </p>
  );
}

export function ErrorMessage({ error, onRetry, retryLabel = 'Try again' }) {
  if (!error) return null;
  return (
    <div className="alert" role="alert">
      <span>{error.message}</span>
      {onRetry && (
        <button type="button" className="button secondary" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
