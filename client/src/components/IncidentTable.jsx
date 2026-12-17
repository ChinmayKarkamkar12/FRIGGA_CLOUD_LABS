import { Link } from 'react-router';
import { formatDate } from '../utils/format.js';
import { Severity, Status } from './Badges.jsx';
import { MiniProgress } from './ProgressLine.jsx';

export function IncidentTable({ incidents }) {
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
            <tr key={incident.id} className={`row-${incident.severity}`}>
              <td>
                <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
              </td>
              <td>{incident.service}</td>
              <td>
                <Severity value={incident.severity} />
              </td>
              <td className="status-cell">
                <MiniProgress status={incident.status} />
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
