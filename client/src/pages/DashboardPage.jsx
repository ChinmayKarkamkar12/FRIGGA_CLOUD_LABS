import { Link } from 'react-router';
import { Severity, Status } from '../components/Badges.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';
import { formatDuration } from '../utils/format.js';
import { SEVERITIES, STATUSES } from '../utils/incidentOptions.js';

function Summary({ data }) {
  const active = SEVERITIES.reduce((sum, severity) => sum + data.activeBySeverity[severity], 0);

  return (
    <div className="dashboard">
      <section className="panel">
        <h2>Needs attention</h2>
        <p className="figure">{active}</p>
        <p className="muted">
          {active === 1 ? 'incident is' : 'incidents are'} open or being investigated
        </p>
        <ul className="rows">
          {SEVERITIES.map((severity) => (
            <li key={severity}>
              <Severity value={severity} />
              <strong>{data.activeBySeverity[severity]}</strong>
            </li>
          ))}
        </ul>
      </section>

      <div className="stack">
        <section className="panel">
          <h2>Average time to resolve</h2>
          {data.meanTimeToResolveMs === null ? (
            <p className="prose muted">Shown once an incident has been resolved.</p>
          ) : (
            <p className="figure">{formatDuration(data.meanTimeToResolveMs)}</p>
          )}
        </section>
        <section className="panel">
          <h2>All incidents</h2>
          <ul className="rows">
            {STATUSES.map((status) => (
              <li key={status}>
                <Link to={`/incidents?status=${status}`}>
                  <Status value={status} />
                </Link>
                <strong>{data.byStatus[status]}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function DashboardPage() {
  useTitle('Dashboard');
  const { data, error, loading, reload } = useApi('/dashboard');

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link className="button" to="/incidents/new">
          Report an incident
        </Link>
      </div>
      <ErrorMessage error={error} onRetry={reload} />
      {loading && <Loading label="Loading dashboard" />}
      {data && <Summary data={data} />}
    </>
  );
}
