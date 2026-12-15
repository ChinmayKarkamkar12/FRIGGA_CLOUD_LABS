import { Link } from 'react-router';
import { useSubmit } from '../hooks/useSubmit.js';
import { SEVERITIES } from '../utils/incidentOptions.js';
import { ErrorMessage } from './Feedback.jsx';
import { Field } from './Field.jsx';
import { UserOptions, WordOptions } from './Options.jsx';

/** Used for both reporting and editing; `incident` holds the starting values. */
export function IncidentForm({ incident = {}, users, onSave, saveLabel, cancelTo }) {
  const { submit, submitting, error, fieldErrors } = useSubmit(onSave);

  function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    submit({ ...values, owner: values.owner || null });
  }

  return (
    <form className="panel form-narrow" onSubmit={handleSubmit}>
      <ErrorMessage error={error} />
      <Field
        label="Title"
        name="title"
        defaultValue={incident.title}
        maxLength={120}
        required
        error={fieldErrors.title}
      />
      <Field
        label="Affected service"
        name="service"
        defaultValue={incident.service}
        maxLength={80}
        required
        hint="For example: payments"
        error={fieldErrors.service}
      />
      <Field
        label="Severity"
        name="severity"
        as="select"
        defaultValue={incident.severity ?? 'medium'}
        error={fieldErrors.severity}
      >
        <WordOptions values={SEVERITIES} />
      </Field>
      <Field
        label="Owner"
        name="owner"
        as="select"
        defaultValue={incident.owner?.id ?? ''}
        error={fieldErrors.owner}
      >
        <option value="">Unassigned</option>
        <UserOptions users={users} />
      </Field>
      <Field
        label="Description"
        name="description"
        as="textarea"
        defaultValue={incident.description}
        maxLength={5000}
        error={fieldErrors.description}
      />
      <div className="actions">
        <button className="button" disabled={submitting}>
          {submitting ? 'Saving…' : saveLabel}
        </button>
        <Link className="button secondary" to={cancelTo}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
