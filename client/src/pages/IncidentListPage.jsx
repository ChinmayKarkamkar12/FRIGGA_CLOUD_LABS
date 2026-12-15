import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Severity, Status } from '../components/Badges.jsx';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { Field } from '../components/Field.jsx';
import { UserOptions, WordOptions } from '../components/Options.jsx';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';
import { formatDate } from '../utils/format.js';
import { SEVERITIES, STATUSES } from '../utils/incidentOptions.js';

const FILTERS = ['search', 'status', 'severity', 'owner'];

function Filters({ params, users, onApply }) {
  function handleSubmit(event) {
    event.preventDefault();
    const values = [...new FormData(event.currentTarget)];
    onApply(values.filter(([, value]) => value.trim()));
  }

  return (
    <form className="filters" role="search" onSubmit={handleSubmit}>
      <Field
        label="Search"
        name="search"
        type="search"
        maxLength={100}
        defaultValue={params.get('search') ?? ''}
      />
      <Field label="Status" name="status" as="select" defaultValue={params.get('status') ?? ''}>
        <option value="">Any status</option>
        <WordOptions values={STATUSES} />
      </Field>
      <Field
        label="Severity"
        name="severity"
        as="select"
        defaultValue={params.get('severity') ?? ''}
      >
        <option value="">Any severity</option>
        <WordOptions values={SEVERITIES} />
      </Field>
      <Field label="Owner" name="owner" as="select" defaultValue={params.get('owner') ?? ''}>
        <option value="">Anyone</option>
        <UserOptions users={users} />
      </Field>
      <button className="button secondary">Apply</button>
    </form>
  );
}

function IncidentTable({ incidents }) {
  return (
    <div className="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Incident</th>
            <th scope="col">Service</th>
            <th scope="col">Severity</th>
            <th scope="col">Status</th>
            <th scope="col">Owner</th>
            <th scope="col">Reported</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident.id}>
              <td>
                <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
              </td>
              <td>{incident.service}</td>
              <td>
                <Severity value={incident.severity} />
              </td>
              <td>
                <Status value={incident.status} />
              </td>
              <td>{incident.owner?.name ?? 'Unassigned'}</td>
              <td>{formatDate(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pager({ page, pageCount, onGo }) {
  if (pageCount <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button
        type="button"
        className="button secondary"
        disabled={page <= 1}
        onClick={() => onGo(page - 1)}
      >
        Previous
      </button>
      <span>
        Page {page} of {pageCount}
      </span>
      <button
        type="button"
        className="button secondary"
        disabled={page >= pageCount}
        onClick={() => onGo(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

function Results({ data, filtered, onGo }) {
  if (data.total === 0) {
    return (
      <div className="panel">
        {filtered ? (
          <p className="prose">
            No incidents match these filters. <Link to="/incidents">Clear filters</Link>
          </p>
        ) : (
          <p className="prose">No incidents yet. When something breaks, report it here.</p>
        )}
      </div>
    );
  }
  if (data.incidents.length === 0) {
    return (
      <div className="panel">
        <p>This page no longer has any incidents.</p>
        <button type="button" className="button secondary" onClick={() => onGo(1)}>
          Go to the first page
        </button>
      </div>
    );
  }
  return (
    <>
      <IncidentTable incidents={data.incidents} />
      <Pager page={data.page} pageCount={data.pageCount} onGo={onGo} />
    </>
  );
}

export function IncidentListPage() {
  useTitle('Incidents');
  // Filters live in the address, so a filtered list can be bookmarked or shared.
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const list = useApi(`/incidents${query ? `?${query}` : ''}`);
  const users = useApi('/users');

  // Filtering and paging replace the button that was pressed. Moving focus to the
  // heading keeps keyboard and screen-reader users from losing their place.
  const heading = useRef(null);
  const shownQuery = useRef(query);
  useEffect(() => {
    if (shownQuery.current === query) return;
    shownQuery.current = query;
    heading.current.focus();
  }, [query]);

  function goToPage(page) {
    const next = new URLSearchParams(params);
    next.set('page', page);
    setParams(next);
  }

  return (
    <>
      <div className="page-head">
        <h1 ref={heading} tabIndex={-1}>
          Incidents
        </h1>
        <Link className="button" to="/incidents/new">
          Report an incident
        </Link>
      </div>

      <ErrorMessage error={users.error} onRetry={users.reload} />
      {users.data && (
        <Filters key={query} params={params} users={users.data.users} onApply={setParams} />
      )}

      <ErrorMessage error={list.error} onRetry={list.reload} />
      {list.loading && <Loading label="Loading incidents" />}
      {list.data && (
        <Results
          data={list.data}
          filtered={FILTERS.some((name) => params.has(name))}
          onGo={goToPage}
        />
      )}
    </>
  );
}
