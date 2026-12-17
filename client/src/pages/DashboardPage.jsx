import { Link } from 'react-router';
import { Severity, Status } from '../components/Badges.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { IncidentTable } from '../components/IncidentTable.jsx';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';
import { formatDuration } from '../utils/format.js';
import { SEVERITIES, STATUSES } from '../utils/incidentOptions.js';

const countIncidents = (count, kind = '') =>
  `${count} ${kind}${kind && ' '}${count === 1 ? 'incident is' : 'incidents are'}`;

/** Says in one sentence how things stand, coloured by the worst active severity. */
function Signal({ activeBySeverity, total }) {
  const worst = SEVERITIES.find((severity) => activeBySeverity[severity] > 0);
  if (!worst) {
    return (
      <section className="signal">
        <h2>Nothing needs attention</h2>
        <p>No incidents are open or being investigated.</p>
      </section>
    );
  }
  return (
    <section className={`signal signal-${worst}`}>
      <h2>{countIncidents(activeBySeverity[worst], worst)} active</h2>
      <p>{countIncidents(total)} open or being investigated in total.</p>
    </section>
  );
}

function Summary({ data }) {
  const { activeBySeverity, byStatus, meanTimeToResolveMs } = data;
  const total = SEVERITIES.reduce((sum, severity) => sum + activeBySeverity[severity], 0);

  return (
    <>
      <Signal activeBySeverity={activeBySeverity} total={total} />
      <div className="dashboard">
        <section className="panel">
          <h2>Active by severity</h2>
          <ul className="bars">
            {SEVERITIES.map((severity) => (
              <li key={severity}>
                <Severity value={severity} />
                <span className={`bar severity-${severity}`} aria-hidden="true">
                  <span style={{ width: `${(activeBySeverity[severity] / (total || 1)) * 100}%` }} />
                </span>
                <strong>{activeBySeverity[severity]}</strong>
              </li>
            ))}
          </ul>
        </section>

        <div className="stack">
          <section className="panel">
            <h2>Average time to resolve</h2>
            {meanTimeToResolveMs === null ? (
              <p className="prose muted">Shown once an incident has been resolved.</p>
            ) : (
              <p className="figure">{formatDuration(meanTimeToResolveMs)}</p>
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
                  <strong>{byStatus[status]}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function LatestIncidents() {
  const { data, error, loading, reload } = useApi('/incidents?limit=5');

  return (
    <section>
      <div className="section-head">
        <h2>Latest incidents</h2>
        <Link to="/incidents">See all incidents</Link>
      </div>
      <ErrorMessage error={error} onRetry={reload} />
      {loading && <Loading label="Loading latest incidents" />}
      {data?.total === 0 && (
        <p className="panel">No incidents yet. When something breaks, report it here.</p>
      )}
      {data?.total > 0 && <IncidentTable incidents={data.incidents} />}
    </section>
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
      <LatestIncidents />
    </>
  );
}
