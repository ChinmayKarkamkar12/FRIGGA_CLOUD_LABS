import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { IncidentForm } from '../components/IncidentForm.jsx';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';

export function NewIncidentPage() {
  useTitle('Report an incident');
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi('/users');

  async function handleSave(values) {
    const { incident } = await api.post('/incidents', values);
    navigate(`/incidents/${incident.id}`);
  }

  return (
    <>
      <div className="page-head">
        <h1>Report an incident</h1>
      </div>
      <ErrorMessage error={error} onRetry={reload} />
      {loading && <Loading />}
      {data && (
        <IncidentForm
          users={data.users}
          onSave={handleSave}
          saveLabel="Report incident"
          cancelTo="/incidents"
        />
      )}
    </>
  );
}
