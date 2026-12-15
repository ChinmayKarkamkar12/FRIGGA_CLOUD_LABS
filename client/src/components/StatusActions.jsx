import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { ErrorMessage } from './Feedback.jsx';
import { Field } from './Field.jsx';

/**
 * Offers only the next step this person may take. This is for convenience: the
 * server checks the same rules again.
 */
export function StatusActions({ incident, onChange, onRefresh }) {
  const { user } = useAuth();
  const { submit, submitting, error, fieldErrors } = useSubmit(async (change) => {
    onChange(await api.post(`/incidents/${incident.id}/status`, change));
  });

  function handleResolve(event) {
    event.preventDefault();
    submit({ status: 'resolved', rootCause: new FormData(event.currentTarget).get('rootCause') });
  }

  return (
    <section className="panel">
      <h2>Next step</h2>
      <ErrorMessage
        error={error}
        onRetry={error?.status === 409 ? onRefresh : undefined}
        retryLabel="Refresh"
      />

      {incident.status === 'open' && (
        <button
          type="button"
          className="button"
          disabled={submitting}
          onClick={() => submit({ status: 'investigating' })}
        >
          Start investigating
        </button>
      )}

      {incident.status === 'investigating' && (
        <form onSubmit={handleResolve}>
          <Field
            label="Root cause"
            name="rootCause"
            as="textarea"
            maxLength={5000}
            required
            hint="What went wrong, so it can be prevented next time"
            error={fieldErrors.rootCause}
          />
          <button className="button" disabled={submitting}>
            Mark as resolved
          </button>
        </form>
      )}

      {incident.status === 'resolved' &&
        (user.role === 'admin' ? (
          <button
            type="button"
            className="button"
            disabled={submitting}
            onClick={() => submit({ status: 'closed' })}
          >
            Close incident
          </button>
        ) : (
          <p className="prose muted">An admin can review and close this incident.</p>
        ))}

      {incident.status === 'closed' && (
        <p className="prose muted">This incident is closed and can no longer be changed.</p>
      )}
    </section>
  );
}
