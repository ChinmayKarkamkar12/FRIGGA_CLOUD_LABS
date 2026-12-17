import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Severity, Status } from '../components/Badges.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { ProgressLine } from '../components/ProgressLine.jsx';
import { StatusActions } from '../components/StatusActions.jsx';
import { Timeline } from '../components/Timeline.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useSubmit } from '../hooks/useSubmit.js';
import { useTitle } from '../hooks/useTitle.js';
import { formatDate } from '../utils/format.js';

function Facts({ incident }) {
  return (
    <section className="panel">
      <h2>Details</h2>
      <dl className="facts">
        <dt>Status</dt>
        <dd>
          <Status value={incident.status} />
        </dd>
        <dt>Severity</dt>
        <dd>
          <Severity value={incident.severity} />
        </dd>
        <dt>Service</dt>
        <dd>{incident.service}</dd>
        <dt>Owner</dt>
        <dd>{incident.owner?.name ?? 'Unassigned'}</dd>
        <dt>Reported by</dt>
        <dd>{incident.createdBy?.name ?? 'Former user'}</dd>
        <dt>Reported</dt>
        <dd>{formatDate(incident.createdAt)}</dd>
        {incident.resolvedAt && (
          <>
            <dt>Resolved</dt>
            <dd>{formatDate(incident.resolvedAt)}</dd>
          </>
        )}
        {incident.closedAt && (
          <>
            <dt>Closed</dt>
            <dd>{formatDate(incident.closedAt)}</dd>
          </>
        )}
      </dl>
    </section>
  );
}

export function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, error, loading, reload, setData } = useApi(`/incidents/${id}`);
  const incident = data?.incident;
  useTitle(incident?.title ?? 'Incident');

  const removal = useSubmit(async () => {
    await api.delete(`/incidents/${id}`);
    navigate('/incidents');
  });

  function handleDelete() {
    if (window.confirm(`Delete "${incident.title}" and its timeline? This cannot be undone.`)) {
      removal.submit();
    }
  }

  if (loading) return <Loading label="Loading incident" />;
  if (error) {
    return (
      <>
        <ErrorMessage error={error} onRetry={reload} />
        <Link to="/incidents">Back to incidents</Link>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{incident.title}</h1>
        <div className="actions">
          {incident.status !== 'closed' && (
            <Link className="button secondary" to={`/incidents/${id}/edit`}>
              Edit
            </Link>
          )}
          {user.role === 'admin' && (
            <button
              type="button"
              className="button danger"
              disabled={removal.submitting}
              onClick={handleDelete}
            >
              Delete
            </button>
          )}
        </div>
      </div>
      <ErrorMessage error={removal.error} />
      <ProgressLine status={incident.status} />

      <div className="detail">
        <div className="stack">
          <section className="panel">
            <h2>Description</h2>
            <p className="prose">{incident.description || 'No description was given.'}</p>
          </section>
          {incident.rootCause && (
            <section className="panel">
              <h2>Root cause</h2>
              <p className="prose">{incident.rootCause}</p>
            </section>
          )}
          <Timeline incident={incident} onChange={setData} />
        </div>
        <div className="stack">
          <StatusActions incident={incident} onChange={setData} onRefresh={reload} />
          <Facts incident={incident} />
        </div>
      </div>
    </>
  );
}
