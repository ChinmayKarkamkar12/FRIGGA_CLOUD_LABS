import { api } from '../api/client.js';
import { useSubmit } from '../hooks/useSubmit.js';
import { formatDate } from '../utils/format.js';
import { ErrorMessage } from './Feedback.jsx';
import { Field } from './Field.jsx';

function NoteForm({ incidentId, onChange }) {
  const { submit, submitting, error, fieldErrors } = useSubmit(async (form) => {
    const message = new FormData(form).get('message');
    onChange(await api.post(`/incidents/${incidentId}/notes`, { message }));
    form.reset();
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit(event.currentTarget);
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorMessage error={error} />
      <Field
        label="Add a note"
        name="message"
        as="textarea"
        maxLength={2000}
        required
        error={fieldErrors.message}
      />
      <button className="button secondary" disabled={submitting}>
        Add note
      </button>
    </form>
  );
}

export function Timeline({ incident, onChange }) {
  return (
    <section className="panel">
      <h2>Timeline</h2>
      <ol className="timeline">
        {incident.timeline.map(({ id, type, message, by, at }) => (
          <li key={id} className={`entry-${type}`}>
            <p className="prose">{message}</p>
            <small>
              {by?.name ?? 'Former user'}, <time dateTime={at}>{formatDate(at)}</time>
            </small>
          </li>
        ))}
      </ol>
      {incident.status !== 'closed' && <NoteForm incidentId={incident.id} onChange={onChange} />}
    </section>
  );
}
