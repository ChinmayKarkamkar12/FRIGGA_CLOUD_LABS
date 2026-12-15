import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { ErrorMessage, Loading } from '../components/Feedback.jsx';
import { IncidentForm } from '../components/IncidentForm.jsx';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';

export function EditIncidentPage() {
  useTitle('Edit incident');
  const { id } = useParams();
  const navigate = useNavigate();
  const details = useApi(`/incidents/${id}`);
  const users = useApi('/users');

  async function handleSave(values) {
    await api.patch(`/incidents/${id}`, values);
    navigate(`/incidents/${id}`);
  }

  return (
    <>
      <div className="page-head">
        <h1>Edit incident</h1>
      </div>
      <ErrorMessage error={details.error} onRetry={details.reload} />
      <ErrorMessage error={users.error} onRetry={users.reload} />
      {(details.loading || users.loading) && <Loading />}
      {details.data && users.data && (
        <IncidentForm
          incident={details.data.incident}
          users={users.data.users}
          onSave={handleSave}
          saveLabel="Save changes"
          cancelTo={`/incidents/${id}`}
        />
      )}
    </>
  );
}
